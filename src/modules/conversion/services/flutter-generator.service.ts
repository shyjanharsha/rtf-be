import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class FlutterGeneratorService {
    private readonly logger = new Logger(FlutterGeneratorService.name);

    async generate(parsedData: any): Promise<string> {
        this.logger.log('Starting Flutter code generation...');

        const { components } = parsedData;
        let dartCode = "import 'package:flutter/material.dart';\n\n";

        for (const component of components) {
            dartCode += this.generateWidget(component);
        }

        return dartCode;
    }

    private generateWidget(component: any): string {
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
}
