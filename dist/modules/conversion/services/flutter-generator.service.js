"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var FlutterGeneratorService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.FlutterGeneratorService = void 0;
const common_1 = require("@nestjs/common");
let FlutterGeneratorService = FlutterGeneratorService_1 = class FlutterGeneratorService {
    constructor() {
        this.logger = new common_1.Logger(FlutterGeneratorService_1.name);
    }
    async generate(parsedData) {
        this.logger.log('Starting Flutter code generation...');
        const { components } = parsedData;
        let dartCode = "import 'package:flutter/material.dart';\n\n";
        for (const component of components) {
            dartCode += this.generateWidget(component);
        }
        return dartCode;
    }
    generateWidget(component) {
        const { name } = component;
        return `
class ${name} extends StatelessWidget {
  const ${name}({super.key});

  @override
  Widget build(BuildContext context) {
    return const Center(
      child: Text('Generated ${name}'),
    );
  }
}
`;
    }
};
exports.FlutterGeneratorService = FlutterGeneratorService;
exports.FlutterGeneratorService = FlutterGeneratorService = FlutterGeneratorService_1 = __decorate([
    (0, common_1.Injectable)()
], FlutterGeneratorService);
//# sourceMappingURL=flutter-generator.service.js.map