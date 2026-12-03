import { io } from 'socket.io-client';
import { readFileSync } from 'fs';

const CONV_ID = 1;

const line = readFileSync('../bob.txt', 'utf-8').split('\n').find((l) => l.includes('session_token'));
const cols = line.split('\t');
const cookie = `${cols[5]}=${cols[6]}`;

const socket = io('http://localhost:3000', { extraHeaders: { cookie }, transports: ['websocket'] });

socket.on('connect', () => {
  console.log('connected, id =', socket.id);
  socket.emit('ping', { test: 1 }, (res) => console.log('🏓 ping :', JSON.stringify(res)));
  socket.emit('chat:send', { conversationId: CONV_ID, content: 'test 1' }, (res) => {
    console.log('chat:send :', JSON.stringify(res));
    process.exit(0);
  });
});
socket.on('disconnect', (reason) => console.log('disconnect :', reason));
socket.on('exception', (e) => console.log('exception :', e));
socket.on('connect_error', (e) => console.log('connect_error :', e.message));
socket.on('chat:message', (m) => console.log('chat:message :', m));

setTimeout(() => { console.log('error exced time 5sec' ); process.exit(1); }, 5000);
