import { Injectable, Logger } from '@nestjs/common';
import {
    StateAnalysis,
    StateManagementStrategy,
    FileAnalysisResult,
} from '../interfaces/analysis.interfaces';

/** NPM packages → canonical strategy */
const STATE_LIBRARY_MAP: Record<string, StateManagementStrategy> = {
    '@reduxjs/toolkit': 'redux',
    'react-redux': 'redux',
    redux: 'redux',
    zustand: 'zustand',
    jotai: 'jotai',
    recoil: 'recoil',
    mobx: 'mobx',
    'mobx-react': 'mobx',
    'mobx-react-lite': 'mobx',
};

/** Hooks that signal state usage. */
const STATE_HOOKS = new Set([
    'useState',
    'useReducer',
    'useContext',
    'useSelector', // react-redux
    'useDispatch', // react-redux
    'useStore',    // zustand / redux
    'useAtom',     // jotai
    'useRecoilState', // recoil
    'useObserver', // mobx
]);

@Injectable()
export class StateDetectorService {
    private readonly logger = new Logger(StateDetectorService.name);

    /**
     * Analyse all file results and determine the state management strategy.
     */
    detect(fileAnalyses: FileAnalysisResult[]): StateAnalysis {
        const librariesDetected = new Set<string>();
        const strategiesDetected = new Set<StateManagementStrategy>();
        const storeFiles: string[] = [];

        let useStateCount = 0;
        let useReducerCount = 0;
        let useContextCount = 0;

        for (const fa of fileAnalyses) {
            // ── Detect libraries from imports ────────────────────────────────────
            for (const imp of fa.imports) {
                const strategy = STATE_LIBRARY_MAP[imp.source];
                if (strategy) {
                    librariesDetected.add(imp.source);
                    strategiesDetected.add(strategy);
                }

                // Provider / Store files heuristic
                const lc = imp.source.toLowerCase();
                if (lc.includes('store') || lc.includes('provider') || lc.includes('context')) {
                    if (imp.isLocal && !storeFiles.includes(fa.path)) {
                        storeFiles.push(fa.path);
                    }
                }
            }

            // ── Count hook usages from component records ─────────────────────────
            for (const comp of fa.components) {
                useStateCount += comp.hooksUsed.filter((h) => h === 'useState').length;
                useReducerCount += comp.hooksUsed.filter((h) => h === 'useReducer').length;
                useContextCount += comp.hooksUsed.filter((h) => h === 'useContext').length;

                // If redux hooks detected, add redux as strategy
                if (
                    comp.hooksUsed.includes('useSelector') ||
                    comp.hooksUsed.includes('useDispatch')
                ) {
                    strategiesDetected.add('redux');
                }
                // Zustand hook
                if (comp.hooksUsed.includes('useStore')) {
                    // Could be zustand or redux — disambiguate via libraries
                    if (librariesDetected.has('zustand')) strategiesDetected.add('zustand');
                }
                // Jotai
                if (comp.hooksUsed.includes('useAtom')) {
                    strategiesDetected.add('jotai');
                }
                // Context
                if (comp.usesContext) {
                    strategiesDetected.add('context-api');
                }
            }
        }

        // ── Also flag files named *store*, *context*, *provider* as store files ──
        for (const fa of fileAnalyses) {
            const base = fa.path.toLowerCase();
            if (
                (base.includes('store') || base.includes('context') || base.includes('provider')) &&
                !storeFiles.includes(fa.path)
            ) {
                storeFiles.push(fa.path);
            }
        }

        // ── Determine primary strategy ────────────────────────────────────────
        const strategy = this.resolvePrimaryStrategy(
            strategiesDetected,
            useStateCount,
            useContextCount,
        );

        this.logger.log(
            `State analysis: strategy=${strategy}, libraries=[${[...librariesDetected].join(', ')}]`,
        );

        return {
            strategy,
            libraries: [...librariesDetected],
            storeFiles,
            useStateCount,
            useReducerCount,
            useContextCount,
        };
    }

    private resolvePrimaryStrategy(
        strategies: Set<StateManagementStrategy>,
        useStateCount: number,
        useContextCount: number,
    ): StateManagementStrategy {
        // Strict library-based precedence
        const priority: StateManagementStrategy[] = [
            'redux', 'mobx', 'zustand', 'jotai', 'recoil', 'context-api',
        ];

        const matched = priority.filter((s) => strategies.has(s));

        if (matched.length === 0) {
            if (useStateCount > 0) return 'useState-only';
            return 'none';
        }

        if (matched.length === 1) return matched[0];

        // Multiple strategies → mixed
        return 'mixed';
    }
}
