import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const target = (await (await fetch('http://127.0.0.1:9333/json/list')).json()).find((item) => item.type === 'page');
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});
let id = 0;
const pending = new Map();
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (!message.id) return;
  const task = pending.get(message.id);
  pending.delete(message.id);
  if (message.error) task.reject(new Error(message.error.message));
  else task.resolve(message.result);
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const messageId = ++id;
  pending.set(messageId, { resolve, reject });
  socket.send(JSON.stringify({ id: messageId, method, params }));
});
const source = path.resolve('design/concept-v1.png');
await send('Page.navigate', { url: pathToFileURL(source).href });
await new Promise((resolve) => setTimeout(resolve, 1000));
const result = await send('Runtime.evaluate', {
  expression: `new Promise((resolve) => {
    const image = document.querySelector('img');
    const convert = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext('2d').drawImage(image, 0, 0);
      resolve(canvas.toDataURL('image/webp', 0.9).split(',')[1]);
    };
    if (image.complete) convert();
    else image.onload = convert;
  })`,
  awaitPromise: true,
  returnByValue: true
});
if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
await writeFile(path.resolve('design/concept-v1.webp'), Buffer.from(result.result.value, 'base64'));
console.log(`Optimized concept image: ${(Buffer.from(result.result.value, 'base64').length / 1024).toFixed(0)} KB`);
socket.close();
