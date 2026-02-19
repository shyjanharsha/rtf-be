import { Injectable } from '@nestjs/common';
import { ProjectAnalysis } from '../../analysis/interfaces/analysis.interfaces';

@Injectable()
export class PromptBuilder {
    buildConversionPrompt(reactCode: string): string {
        return `
            Act as a Senior Flutter Architect and expert in React manual transpilation. 
            Your task is to convert the provided React Functional Component into a production-grade, idiomatic Flutter Widget.

            ### CONVERSION RULES:
            1.  **State Management**:
                - If the component uses \`useState\`, convert it into a \`StatefulWidget\` with a corresponding \`State\` class.
                - Initialize state variables in the \`State\` class.
                - Map \`setCount(newCount)\` or \`setCount(prev => prev + 1)\` to \`setState(() => _count = ...)\`.
            2.  **Widget Mapping**:
                - \`div\` (with flex properties) -> \`Column\`, \`Row\`, or \`Flex\`.
                - \`div\` (standard/container) -> \`Container\` or \`SizedBox\`.
                - \`span\`, \`p\`, \`h1-h6\` -> \`Text\` with appropriate \`TextStyle\`.
                - \`button\` -> \`ElevatedButton\`, \`TextButton\`, or \`IconButton\`.
                - \`img\` -> \`Image.network\` or \`CachedNetworkImage\`.
                - \`input\` -> \`TextField\`.
                - Lists (\`map\`) -> \`ListView.builder\` or \`Column\` children.
            3.  **Styling**:
                - Convert inline CSS/Tailwind styles to Flutter properties:
                    - \`padding\` -> \`Padding\` widget or \`EdgeInsets\`.
                    - \`margin\` -> \`Container(margin: ...)\`.
                    - \`background-color\` -> \`BoxDecoration(color: ...)\`.
                    - \`border-radius\` -> \`BorderRadius.circular(...)\`.
                    - \`display: flex\` -> Use \`MainAxisAlignment\` and \`CrossAxisAlignment\`.
            4.  **Syntax & Logic**:
                - Use \`final\` for immutable properties.
                - Use \`const\` constructors where possible.
                - Follow Dart linting rules (PascalCase for classes, camelCase for variables).
            5.  **Events**:
                - \`onClick\` -> \`onPressed\` or \`onTap\`.
                - \`onChange\` -> \`onChanged\`.

            ### OUTPUT CONSTRAINT:
            - Return ONLY the valid Dart code.
            - Do NOT include markdown code blocks (\` \` \` dart).
            - Do NOT provide any explanations, comments, or prose outside of the code.

            ### REACT SOURCE CODE:
            ${reactCode}
        `.trim();
    }

    buildRefactorPrompt(dartCode: string): string {
        return `
      Refactor the following Flutter code for better performance and readability.
      Ensure it follows the latest Flutter best practices.

      Flutter Code:
      \`\`\`dart
      ${dartCode}
      \`\`\`
    `;
    }

    // ── Stage 2: Migration Planner Prompt ──────────────────────────────────

    /**
     * Builds the complete Migration Planner prompt.
     *
     * Determinism levers baked into the prompt:
     * - State strategy table has a strict priority order.
     * - File role rules are deterministic (path-pattern based).
     * - The output JSON schema is fully specified so the model cannot invent fields.
     * - All class names must be algorithmically derived from the React component name.
     */
    buildMigrationPlanPrompt(analysis: ProjectAnalysis, flutterPackageName: string): string {
        // Compact analysis to avoid bloating token budget
        const compactAnalysis = this.compactAnalysis(analysis);

        return `You are a Flutter Migration Architect with deep expertise in React-to-Flutter migrations.
Your task is to produce a precise, ordered migration plan as strict JSON.

### REACT PROJECT ANALYSIS (Stage 1 output):
${JSON.stringify(compactAnalysis, null, 2)}

---

### FLUTTER PACKAGE NAME:
"${flutterPackageName}"

---

### FILE ROLE RULES (apply in order, first match wins):
| Condition | role |
|---|---|
| React root entry file (index.tsx / main.tsx / App.tsx at root) | "root" |
| File mapped to a route in routing.routes[] | "page" |
| File name contains "context" or "Context" | "context" |
| File name contains "store", "slice", "reducer", "Store" | "store" |
| File name contains "hook" / starts with "use" | "hook" |
| File is in /utils/, /helpers/, /lib/, /services/ | "utility" |
| File contains ".d.ts" or only exports types/interfaces | "type" |
| Otherwise a component | "component" |

---

### STATE STRATEGY MAPPING (choose ONE based on analysis.state.strategy):
| React strategy | Flutter flutterStateStrategy | Per-file stateStrategy for UI files |
|---|---|---|
| none / useState-only | "useState-only" | "setState" for files with useState, else "none" |
| context-api | "context-api" | "provider" |
| redux | "redux" | "flutter_bloc" |
| zustand | "zustand" | "riverpod" |
| jotai | "jotai" | "riverpod" |
| recoil | "recoil" | "riverpod" |
| mobx | "mobx" | "riverpod" |
| mixed | "mixed" | use best fit per file |

---

### WIDGET TYPE RULES:
| Condition | widgetType |
|---|---|
| role = "root" | "MaterialApp" |
| role = "store" / "utility" / "hook" / "type" / "context" | "none" |
| component has useState or useReducer hook | "StatefulWidget" |
| otherwise | "StatelessWidget" |

---

### FLUTTER FILE PATH RULES:
| role | Flutter path pattern |
|---|---|
| root | lib/main.dart |
| page | lib/pages/<snake_case_name>_page.dart |
| component | lib/widgets/<snake_case_name>.dart |
| layout | lib/layouts/<snake_case_name>.dart |
| store (redux/zustand) | lib/bloc/<snake_case_name>_bloc.dart |
| store (context) | lib/providers/<snake_case_name>_provider.dart |
| hook | lib/hooks/<snake_case_name>.dart |
| utility | lib/utils/<snake_case_name>.dart |
| context | lib/providers/<snake_case_name>_provider.dart |
| type | lib/models/<snake_case_name>.dart |

snake_case rule: "UserProfileCard" → "user_profile_card"

---

### DART CLASS NAME RULES:
- Derive from the React component name already in PascalCase.
- If no component name: derive from the file name in PascalCase.
- For "page" role: suffix with "Page" (e.g. "HomePage").
- For "root" role: use "MyApp" (or "${this.toPascalCase(flutterPackageName)}App").
- Never invent a class name that doesn't derive from the source.

---

### CONVERSION ORDER RULES:
- root file MUST be order=0.
- Files with no dependencies get lower order numbers.
- Files that import other project files get higher numbers.
- Use a topological sort mentally — if A imports B, B must have a lower order than A.
- Assign sequential integers starting from 0.

---

### PUBSPEC DEPENDENCIES:
Based on the detected state strategy and routing library, include appropriate packages:
- Always include: flutter (sdk), cupertino_icons
- State:
  - flutter_bloc → "flutter_bloc: ^8.1.0", "equatable: ^2.0.5"
  - provider → "provider: ^6.1.0"
  - riverpod → "flutter_riverpod: ^2.4.0"
- Routing:
  - react-router-dom present → "go_router: ^12.1.0"
- Network images → "cached_network_image: ^3.3.0" (only if img tags detected)

---

### OUTPUT FORMAT:
Return ONLY this exact JSON structure. No markdown, no prose, no extra keys.

{
  "flutterPackageName": "${flutterPackageName}",
  "flutterStateStrategy": "<strategy from table above>",
  "reactRouterLibrary": "<from analysis.routing.library>",
  "flutterRoutes": [
    {
      "path": "<route path>",
      "name": "<camelCase route name>",
      "widgetClass": "<PascalCase class>",
      "importPath": "<lib/pages/...dart>"
    }
  ],
  "pubspecDependencies": [
    { "package": "<name>", "version": "<version string>", "reason": "<why needed>" }
  ],
  "files": [
    {
      "order": 0,
      "role": "<role>",
      "reactFile": "<relative path>",
      "flutterFile": "<lib/... path>",
      "dartClassName": "<PascalCase>",
      "widgetType": "<widgetType>",
      "stateStrategy": "<fileStateStrategy>",
      "dependencies": ["<flutterFile paths of files this imports>"],
      "notes": "<short migration note or empty string>"
    }
  ]
}`.trim();
    }

    // ── Private helpers ────────────────────────────────────────────────────

    /**
     * Strips the raw AST and bulky data from the analysis to keep the prompt
     * within a manageable token budget. Preserves all semantically useful fields.
     */
    private compactAnalysis(analysis: ProjectAnalysis): object {
        return {
            rootFile: analysis.rootFile,
            totalFiles: analysis.totalFiles,
            routing: {
                library: analysis.routing.library,
                routes: analysis.routing.routes,
                configFiles: analysis.routing.configFiles,
            },
            state: analysis.state,
            componentGraph: {
                rootComponent: analysis.componentGraph.rootComponent,
                totalComponents: analysis.componentGraph.totalComponents,
                // Send only name, file, children — skip parents & depth to save tokens
                nodes: Object.fromEntries(
                    Object.entries(analysis.componentGraph.nodes).map(([k, v]) => [
                        k,
                        { name: v.name, file: v.file, children: v.children },
                    ]),
                ),
            },
            // Strip full AST, keep only path + component names + local deps
            files: analysis.fileAnalyses.map((fa) => ({
                path: fa.path,
                hasJSX: fa.hasJSX,
                components: fa.components.map((c) => ({
                    name: c.name,
                    declarationType: c.declarationType,
                    hooksUsed: c.hooksUsed,
                    hasLocalState: c.hasLocalState,
                })),
                localDependencies: fa.localDependencies,
                exports: fa.exports,
            })),
            unsupportedPatterns: analysis.unsupportedPatterns,
        };
    }

    private toPascalCase(str: string): string {
        return str
            .split(/[_\-\s]+/)
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join('');
    }

    // ── Stage 3: Flutter Generator Prompt ─────────────────────────────────

    /**
     * Builds the per-file Flutter Generator prompt.
     *
     * Context supplied to the AI:
     *  1. The React source code to convert
     *  2. The plan entry (role, widgetType, stateStrategy, dartClassName)
     *  3. Dart source of already-converted dependencies (for import paths)
     *  4. Project-level package name
     *
     * Determinism levers:
     *  - temperature=0 set by caller
     *  - Strict "pure Dart, no markdown" output constraint
     *  - Role-specific supplementary rules injected into the prompt
     */
    buildFlutterGeneratorPrompt(ctx: FlutterGeneratorContext): string {
        const roleInstructions = this.buildRoleInstructions(ctx);
        const stateInstructions = this.buildStateInstructions(ctx.stateStrategy);
        const depContext = this.buildDependencyContext(ctx.dependencyDartCodes);

        return `You are a Senior Flutter Engineer performing a React-to-Flutter migration.
Convert the React source file below into idiomatic, production-ready Dart code.

### CURRENT FILE PLAN:
- React file: ${ctx.reactFile}
- Output Dart file: ${ctx.flutterFile}
- Class name: ${ctx.dartClassName}
- Widget type: ${ctx.widgetType}
- State strategy: ${ctx.stateStrategy}
- Role: ${ctx.role}
- Flutter package: ${ctx.flutterPackageName}
- Migration notes (from planner): ${ctx.notes || 'none'}

---

### WIDGET CONVERSION RULES:
| React | Flutter |
|---|---|
| \`<div style={{display:'flex',flexDirection:'column'}}>\` | \`Column(children: [])\` |
| \`<div style={{display:'flex'}}>\` | \`Row(children: [])\` |
| \`<div>\` / \`<section>\` | \`Container()\` or \`SizedBox()\` |
| \`<span>\`, \`<p>\`, \`<h1-h6>\` | \`Text('...', style: TextStyle(...))\` |
| \`<button onClick={fn}>\` | \`ElevatedButton(onPressed: fn, child: Text('...'))\` |
| \`<input onChange={fn}>\` | \`TextField(onChanged: fn)\` |
| \`<img src="...">\` | \`Image.network('...')\` |
| \`array.map(x => <C/>)\` | \`...list.map((x) => C()).toList()\` or \`ListView.builder\` |
| \`className="..."\` | Inline \`ThemeData\` / \`BoxDecoration\` / \`TextStyle\` |
| \`style={{padding:'8px'}}\` | \`Padding(padding: EdgeInsets.all(8))\` |
| \`style={{margin:'8px'}}\` | \`Container(margin: EdgeInsets.all(8))\` |
| \`style={{color:'red'}}\` | \`TextStyle(color: Colors.red)\` |
| \`style={{backgroundColor:'#fff'}}\` | \`BoxDecoration(color: Color(0xFFFFFFFF))\` |
| \`style={{borderRadius:'8px'}}\` | \`BorderRadius.circular(8)\` |

---

### DART CODING STANDARDS:
- First line: \`import 'package:flutter/material.dart';\`
- Use \`const\` constructors wherever possible
- PascalCase for class names, camelCase for variables/functions
- \`final\` for immutable fields
- Use \`super.key\` in constructors: \`const MyWidget({super.key});\`
- Return a widget tree from \`build(BuildContext context)\`

---

${roleInstructions}

---

${stateInstructions}

---

${depContext}

---

### REACT SOURCE CODE TO CONVERT:
\`\`\`tsx
${ctx.reactSourceCode}
\`\`\`

---

### OUTPUT RULES (CRITICAL):
1. Return ONLY the Dart source code.
2. DO NOT include \`\`\`dart fences or any markdown.
3. DO NOT include explanations, comments about the conversion, or prose.
4. Start directly with import statements.
5. The class MUST be named exactly: \`${ctx.dartClassName}\`
6. The file MUST compile with \`dart analyze\` (no syntax errors).`.trim();
    }

    private buildRoleInstructions(ctx: FlutterGeneratorContext): string {
        switch (ctx.role) {
            case 'root':
                return `### ROOT FILE RULES:
- Generate a full \`void main() => runApp(const ${ctx.dartClassName}());\`
- \`${ctx.dartClassName}\` extends \`StatelessWidget\` and returns a \`MaterialApp\`
- Wire GoRouter if routes exist: import \`package:go_router/go_router.dart\`
- Set \`title\`, \`theme\`, and the \`router\` / \`home\` property`;

            case 'page':
                return `### PAGE FILE RULES:
- Class name MUST end with "Page": \`${ctx.dartClassName}\`
- Extract URL parameters from \`GoRouterState\` or constructor args
- Wrap content in a \`Scaffold\` with \`AppBar\`
- If the React page uses \`useEffect\` for data fetching, create an \`initState()\` equivalent`;

            case 'store':
                return `### STORE / STATE FILE RULES:
- NO widget code — this is a pure state/logic file
- If stateStrategy is "flutter_bloc": generate a BLoC class (Events, States, Bloc)
- If stateStrategy is "riverpod": generate a StateNotifier + StateNotifierProvider
- Mirror the React store's initial state and action handlers
- Export the class, do NOT export private _ members`;

            case 'hook':
                return `### HOOK FILE RULES:
- React hooks become Dart mixins or plain classes (no StatefulWidget)
- Custom hooks with state → \`StatefulMixin\` or a \`ChangeNotifier\` class
- Custom hooks that are pure utilities → plain Dart functions in a file
- Do NOT use UI widgets`;

            case 'context':
                return `### CONTEXT FILE RULES:
- React Context → \`InheritedWidget\` or \`ChangeNotifierProvider\`
- If using Provider package: generate a \`ChangeNotifier\` class + \`ChangeNotifierProvider\`
- Include an \`of(context)\` static convenience method`;

            case 'utility':
                return `### UTILITY FILE RULES:
- No widgets, no BuildContext
- Convert TS utility functions to Dart top-level functions or a helper class
- Use Dart-idiomatic patterns: extension methods where appropriate
- Maintain the same function signatures as closely as possible`;

            default:
                return `### COMPONENT RULES:
- Generate a \`${ctx.widgetType}\` class
- Accept props as constructor parameters with \`final\` fields
- If the component uses local state (useState), use \`StatefulWidget\` with \`setState()\``;
        }
    }

    private buildStateInstructions(strategy: string): string {
        switch (strategy) {
            case 'flutter_bloc':
                return `### STATE: flutter_bloc
- Use \`BlocBuilder<XBloc, XState>\` to read state
- Use \`context.read<XBloc>().add(XEvent())\` to dispatch
- Import: \`package:flutter_bloc/flutter_bloc.dart\``;

            case 'provider':
                return `### STATE: Provider
- Use \`Consumer<XModel>\` or \`Provider.of<XModel>(context)\`
- Import: \`package:provider/provider.dart\``;

            case 'riverpod':
                return `### STATE: Riverpod
- Extend \`ConsumerWidget\` instead of \`StatelessWidget\`
- Use \`ref.watch(xProvider)\` to read state
- Use \`ref.read(xProvider.notifier)\` to mutate
- Import: \`package:flutter_riverpod/flutter_riverpod.dart\``;

            case 'setState':
                return `### STATE: StatefulWidget / setState
- Use \`StatefulWidget\` + \`State<X>\`
- Declare state variables as private fields: \`int _count = 0;\`
- Wrap mutations in \`setState(() { _count++; });\``;

            default:
                return `### STATE: none
- Use a \`StatelessWidget\` — no local or external state needed`;
        }
    }

    private buildDependencyContext(deps: Record<string, string>): string {
        if (!deps || Object.keys(deps).length === 0) {
            return '### DEPENDENCIES:\nNo converted dependencies available yet.';
        }

        const entries = Object.entries(deps)
            .map(([file, code]) => {
                // Only show first 30 lines of each dep to save tokens
                const preview = code.split('\n').slice(0, 30).join('\n');
                return `#### ${file}\n\`\`\`dart\n${preview}\n...\n\`\`\``;
            })
            .join('\n\n');

        return `### DEPENDENCIES (already converted — use these for imports):
Use the exact class names and import paths shown below.
${entries}`;
    }
}

export interface FlutterGeneratorContext {
    /** Relative React source file path */
    reactFile: string;
    /** Relative Dart output file path (e.g. lib/pages/home_page.dart) */
    flutterFile: string;
    /** PascalCase class name */
    dartClassName: string;
    /** Widget type from the migration plan */
    widgetType: string;
    /** Per-file state strategy from the migration plan */
    stateStrategy: string;
    /** File role from the migration plan */
    role: string;
    /** Flutter package name */
    flutterPackageName: string;
    /** Migration notes from the planner */
    notes: string;
    /** Raw React/TS source code of the file being converted */
    reactSourceCode: string;
    /** Map of flutterFile → dartCode for files already converted in this session */
    dependencyDartCodes: Record<string, string>;
}


