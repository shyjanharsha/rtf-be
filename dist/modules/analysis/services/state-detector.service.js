"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var StateDetectorService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.StateDetectorService = void 0;
const common_1 = require("@nestjs/common");
const STATE_LIBRARY_MAP = {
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
const STATE_HOOKS = new Set([
    'useState',
    'useReducer',
    'useContext',
    'useSelector',
    'useDispatch',
    'useStore',
    'useAtom',
    'useRecoilState',
    'useObserver',
]);
let StateDetectorService = StateDetectorService_1 = class StateDetectorService {
    constructor() {
        this.logger = new common_1.Logger(StateDetectorService_1.name);
    }
    detect(fileAnalyses) {
        const librariesDetected = new Set();
        const strategiesDetected = new Set();
        const storeFiles = [];
        let useStateCount = 0;
        let useReducerCount = 0;
        let useContextCount = 0;
        for (const fa of fileAnalyses) {
            for (const imp of fa.imports) {
                const strategy = STATE_LIBRARY_MAP[imp.source];
                if (strategy) {
                    librariesDetected.add(imp.source);
                    strategiesDetected.add(strategy);
                }
                const lc = imp.source.toLowerCase();
                if (lc.includes('store') || lc.includes('provider') || lc.includes('context')) {
                    if (imp.isLocal && !storeFiles.includes(fa.path)) {
                        storeFiles.push(fa.path);
                    }
                }
            }
            for (const comp of fa.components) {
                useStateCount += comp.hooksUsed.filter((h) => h === 'useState').length;
                useReducerCount += comp.hooksUsed.filter((h) => h === 'useReducer').length;
                useContextCount += comp.hooksUsed.filter((h) => h === 'useContext').length;
                if (comp.hooksUsed.includes('useSelector') ||
                    comp.hooksUsed.includes('useDispatch')) {
                    strategiesDetected.add('redux');
                }
                if (comp.hooksUsed.includes('useStore')) {
                    if (librariesDetected.has('zustand'))
                        strategiesDetected.add('zustand');
                }
                if (comp.hooksUsed.includes('useAtom')) {
                    strategiesDetected.add('jotai');
                }
                if (comp.usesContext) {
                    strategiesDetected.add('context-api');
                }
            }
        }
        for (const fa of fileAnalyses) {
            const base = fa.path.toLowerCase();
            if ((base.includes('store') || base.includes('context') || base.includes('provider')) &&
                !storeFiles.includes(fa.path)) {
                storeFiles.push(fa.path);
            }
        }
        const strategy = this.resolvePrimaryStrategy(strategiesDetected, useStateCount, useContextCount);
        this.logger.log(`State analysis: strategy=${strategy}, libraries=[${[...librariesDetected].join(', ')}]`);
        return {
            strategy,
            libraries: [...librariesDetected],
            storeFiles,
            useStateCount,
            useReducerCount,
            useContextCount,
        };
    }
    resolvePrimaryStrategy(strategies, useStateCount, useContextCount) {
        const priority = [
            'redux', 'mobx', 'zustand', 'jotai', 'recoil', 'context-api',
        ];
        const matched = priority.filter((s) => strategies.has(s));
        if (matched.length === 0) {
            if (useStateCount > 0)
                return 'useState-only';
            return 'none';
        }
        if (matched.length === 1)
            return matched[0];
        return 'mixed';
    }
};
exports.StateDetectorService = StateDetectorService;
exports.StateDetectorService = StateDetectorService = StateDetectorService_1 = __decorate([
    (0, common_1.Injectable)()
], StateDetectorService);
//# sourceMappingURL=state-detector.service.js.map