// Conservative code-based planning, not live quotas or permission to activate.
export function resourcePlan({groups=20,youtubeGroups=16,readAttempts=50,writeAttempts=5,providerPerGroup=12,snapshotBytes=262144}={}){
 if(![groups,youtubeGroups,readAttempts,writeAttempts,providerPerGroup,snapshotBytes].every(Number.isSafeInteger)||groups<1||youtubeGroups<0||youtubeGroups>groups||[readAttempts,writeAttempts,providerPerGroup,snapshotBytes].some(x=>x<1))throw Error('Invalid planning input');
 const reads=groups*readAttempts,writes=groups*writeAttempts;
 const result={privateLean:{groups,admittedReadAttempts:reads,admittedWriteAttempts:writes,maxAdmittedQuotaUpdates:reads+writes,maxProviderRequests:writes*providerPerGroup,maxYoutubeProviderRequests:youtubeGroups*writeAttempts*providerPerGroup,maxTwitchProviderRequests:(groups-youtubeGroups)*writeAttempts*providerPerGroup,maxLogicalSnapshotBytes:groups*snapshotBytes,readRequestsPerLoad:groups,maxReadRequestsPerLoad:groups*2,fullWriteRounds:writeAttempts,fullReadRoundsWithoutRetry:readAttempts,fullReadRoundsAllRetried:Math.floor(readAttempts/2)},futureCron:{runsPer24h:288,maxExternalRequestsPer24h:288*45,maxFeedWritesPer24h:288,youtubeListUnitsEstimate:288*16,searchSlotsPer24h:72,rotationYoutubeMinutes:40,rotationTwitchMinutes:15}};
 if(!Object.values(result.privateLean).every(Number.isSafeInteger))throw Error('Planning overflow');
 return result;
}
