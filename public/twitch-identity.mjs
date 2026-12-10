// Match the exact login and, when pinned, its verified stable account ID.
export function matchingTwitchUser(channel,users){
 if(!Array.isArray(users))return null;
 const matches=users.filter(u=>u?.login===channel.id);
 if(matches.length!==1)return null;
 const user=matches[0];
 if(typeof user.id!=='string'||!/^[1-9]\d*$/.test(user.id))return null;
 if(channel.platformAccountId!==undefined&&channel.platformAccountId!==user.id)return null;
 if(users.filter(u=>u?.id===user.id).length!==1)return null;
 return user;
}
