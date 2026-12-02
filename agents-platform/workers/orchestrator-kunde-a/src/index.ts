import { PipelineWorkflow, orchestratorHandler } from "@itx/shared";

/** Workflow-Klasse dieses Kunden (Name muss zu class_name in wrangler.jsonc passen). */
export class KundeAPipeline extends PipelineWorkflow {}

export default orchestratorHandler;
