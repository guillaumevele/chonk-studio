import {z} from 'zod'
// Accept the saved palette key without advertising it in new MCP schemas.
export const themeField=options=>z.preprocess(value=>value==='mistral'?'ember':value,z.enum(options))
