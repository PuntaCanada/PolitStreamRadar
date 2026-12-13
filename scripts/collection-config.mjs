import {privateDeploymentIssues} from './private-deployment-policy.mjs';
export const COLLECTION_CRON='*/5 * * * *';
// Pure preparation only. No file write, deploy or activation on import.
export function collectionDeploymentConfig(base,approved=false){
 if(typeof approved!=='boolean'||privateDeploymentIssues(base,{websiteApproved:true}).length)throw Error('invalid_off_baseline');
 const next=structuredClone(base);
 if(approved){next.triggers.crons=[COLLECTION_CRON];next.vars.COLLECTION_APPROVED='true'}
 return next;
}
