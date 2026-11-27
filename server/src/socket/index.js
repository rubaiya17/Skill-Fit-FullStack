let ioRef;
export function initSocket(io){ioRef=io;io.on('connection',socket=>{socket.on('join',userId=>{if(userId)socket.join(String(userId));});});}
export function emitToUser(userId,event,payload){ioRef?.to(String(userId)).emit(event,payload);}
