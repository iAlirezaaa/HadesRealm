const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

// This isolated lifecycle fixture must never attach Playwright: its focus
// emulation can keep a background document visible. Use real Chromium CDP
// targets and pointer input; never override document visibility or dispatch
// visibility events ourselves.
export async function connectNativePage(endpoint) {
  const version = await (await fetch(endpoint + '/json/version', { signal: AbortSignal.timeout(10000) })).json();
  const socket = new WebSocket(version.webSocketDebuggerUrl);
  const pending = new Map(), errors = [];
  let sequence = 0, sessionId;
  const fail = error => {
    for (const item of pending.values()) { clearTimeout(item.timer); item.reject(error); }
    pending.clear();
  };
  socket.addEventListener('close', () => fail(new Error('Native CDP connection closed')));
  socket.addEventListener('error', () => fail(new Error('Native CDP connection failed')));
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.exceptionThrown' && message.sessionId === sessionId) errors.push(message.params.exceptionDetails);
    const item = pending.get(message.id);
    if (!item) return;
    pending.delete(message.id); clearTimeout(item.timer);
    if (message.error) item.reject(new Error(`${item.method}: ${message.error.message}`));
    else item.resolve(message.result);
  });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Native CDP connection timeout')), 10000);
      socket.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
      socket.addEventListener('error', () => { clearTimeout(timer); reject(new Error('Native CDP connection failed')); }, { once: true });
      socket.addEventListener('close', () => { clearTimeout(timer); reject(new Error('Native CDP connection closed')); }, { once: true });
    });
    const send = (method, params = {}, session) => new Promise((resolve, reject) => {
      if (socket.readyState !== WebSocket.OPEN) return reject(new Error('Native CDP is not open'));
      const id = ++sequence;
      const timer = setTimeout(() => { pending.delete(id); reject(new Error(`${method}: Native CDP command timeout`)); }, 10000);
      pending.set(id, { method, timer, resolve, reject });
      try { socket.send(JSON.stringify({ id, method, params, ...(session ? { sessionId: session } : {}) })); }
      catch (error) { pending.delete(id); clearTimeout(timer); reject(error); }
    });
    const { targetInfos } = await send('Target.getTargets');
    const pages = targetInfos.filter(target => target.type === 'page');
    if (pages.length !== 1) throw new Error('Expected one initial native browser tab');
    const targetId = pages[0].targetId;
    ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
    const command = (method, params) => send(method, params, sessionId);
    await command('Runtime.enable'); await command('Page.enable');
    const evaluate = async (fn, arg) => {
      const expression = `(${fn.toString()})(${arg === undefined ? '' : JSON.stringify(arg)})`;
      const result = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      return result.result.value;
    };
    const waitFor = async (fn, arg, timeout = 90000) => {
      const deadline = Date.now() + timeout;
      do {
        const result = await evaluate(fn, arg);
        if (result) return result;
        await delay(50);
      } while (Date.now() < deadline);
      throw new Error(`Native page condition timed out after ${timeout} ms`);
    };
    const click = async selector => {
      const point = await waitFor(selector => {
        const element = document.querySelector(selector);
        if (!element || element.disabled) return false;
        element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const rect = element.getBoundingClientRect();
        const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
        const hit = document.elementFromPoint(x, y);
        return rect.width > 0 && rect.height > 0 && (hit === element || element.contains(hit)) ? { x, y } : false;
      }, selector);
      await command('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
      await command('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', buttons: 1, clickCount: 1, ...point });
      await command('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', buttons: 0, clickCount: 1, ...point });
    };
    return { browser: version.Browser, targetId, send, command, evaluate, waitFor, click, errors, close: () => socket.close() };
  } catch (error) { socket.close(); throw error; }
}
