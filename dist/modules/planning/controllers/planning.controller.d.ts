import { MigrationPlannerService } from '../services/migration-planner.service';
import { CreateMigrationPlanDto } from '../dto/create-migration-plan.dto';
import { MigrationPlan } from '../interfaces/migration-plan.interfaces';
export declare class PlanningController {
    private readonly plannerService;
    private readonly logger;
    constructor(plannerService: MigrationPlannerService);
    createPlan(dto: CreateMigrationPlanDto): Promise<MigrationPlan>;
}
