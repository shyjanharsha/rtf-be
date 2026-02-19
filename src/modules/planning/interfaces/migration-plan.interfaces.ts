import {
    StateManagementStrategy,
    RouterLibrary,
} from '../../analysis/interfaces/analysis.interfaces';

// ─────────────────────────────────────────────────────────────────────────────
// Per-file plan
// ─────────────────────────────────────────────────────────────────────────────

/**
 * The role a React file plays in the project.
 * Drives how the Flutter equivalent is structured.
 */
export type FileRole =
    | 'root'       // index.tsx → lib/main.dart
    | 'page'       // /routes/* → lib/pages/*_page.dart
    | 'component'  // reusable UI → lib/widgets/*
    | 'layout'     // layout wrappers → lib/layouts/*
    | 'store'      // Redux/Zustand store → lib/bloc/ or lib/providers/
    | 'hook'       // custom hooks → lib/hooks/ (mixins / utils)
    | 'utility'    // helpers, constants → lib/utils/
    | 'context'    // Context definitions → lib/providers/
    | 'type'       // TS types only → (skipped or lib/models/)
    | 'unknown';

/**
 * The Flutter widget type to generate for a given component.
 */
export type FlutterWidgetType =
    | 'MaterialApp'
    | 'StatelessWidget'
    | 'StatefulWidget'
    | 'InheritedWidget'
    | 'none'; // for non-UI files (stores, utils, types)

/**
 * State strategy for a single file (may differ from project-level strategy).
 */
export type FileStateStrategy =
    | 'none'
    | 'setState'       // StatefulWidget setState
    | 'provider'       // Provider package
    | 'flutter_bloc'   // BLoC pattern
    | 'riverpod'       // Riverpod
    | 'get_it';        // Service locator for utility injection

/** The plan for converting a single React source file. */
export interface FileMigrationPlan {
    /** Conversion order index — 0 means first. Derived from dependency topo-sort. */
    order: number;
    /** Role this file plays */
    role: FileRole;
    /** Source React/TS file path (relative, from project root) */
    reactFile: string;
    /** Target Dart file path (relative, from Flutter project root) */
    flutterFile: string;
    /** PascalCase class name to use in the generated Dart file */
    dartClassName: string;
    /** Flutter widget type to generate */
    widgetType: FlutterWidgetType;
    /** State strategy to apply for this specific file */
    stateStrategy: FileStateStrategy;
    /**
     * Flutter file paths this file depends on (already converted or being converted).
     * Used by Stage 3 to supply context to the Flutter Generator AI.
     */
    dependencies: string[];
    /** Any migration notes the AI flagged for this file */
    notes: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Route plan
// ─────────────────────────────────────────────────────────────────────────────

/** A single GoRouter route definition. */
export interface FlutterRoutePlan {
    /** URL path, e.g. "/users/:id" */
    path: string;
    /** GoRouter route name, e.g. "userDetail" */
    name: string;
    /** The Flutter widget class for this route */
    widgetClass: string;
    /** Dart import path for the widget */
    importPath: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Dependency plan
// ─────────────────────────────────────────────────────────────────────────────

/** A single pubspec.yaml dependency line. */
export interface PubspecDependency {
    package: string;
    version: string;
    reason: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Top-level migration plan
// ─────────────────────────────────────────────────────────────────────────────

/**
 * The output of Stage 2 — Migration Planner.
 * This is consumed by Stage 3 (per-file Flutter Generator).
 */
export interface MigrationPlan {
    /** Flutter package name (snake_case), derived from the React project name */
    flutterPackageName: string;
    /** Project-level state management strategy chosen for Flutter */
    flutterStateStrategy: StateManagementStrategy;
    /** Routing library detected in React */
    reactRouterLibrary: RouterLibrary;
    /** GoRouter route definitions to generate */
    flutterRoutes: FlutterRoutePlan[];
    /** All pubspec.yaml dependencies the generated project will need */
    pubspecDependencies: PubspecDependency[];
    /** Ordered list of file conversion plans (index 0 = root file first) */
    files: FileMigrationPlan[];
    /** Total files to convert */
    totalFiles: number;
    /** AI model used to generate the plan */
    generatedBy: string;
    /** ISO timestamp */
    plannedAt: string;
}
