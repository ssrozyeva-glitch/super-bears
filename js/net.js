// Связь в реальном времени через Supabase Realtime (WebSocket, без библиотек).
export function createNet({ url, key, WebSocket = globalThis.WebSocket }) {
  const address = url.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + key + '&vsn=1.0.0';
  let ws = null, topic = '', ref = 0, beat = 0, again = 0, wanted = false, ready = false;
  const push = (event, payload, to = topic) => ws?.readyState === 1 && ws.send(JSON.stringify({ topic:to, event, payload, ref:String(++ref), join_ref:to === topic ? '1' : null }));

  function connect(onMessage, done) {
    ready = false;
    ws = new WebSocket(address);
    ws.onopen = () => {
      ws.send(JSON.stringify({ topic, event:'phx_join', ref:'1', join_ref:'1',
        payload:{ config:{ broadcast:{ self:false, ack:false }, presence:{ key:'', enabled:false }, private:false } } }));
      ref = 1;
      beat = setInterval(() => push('heartbeat', {}, 'phoenix'), 20000);
    };
    ws.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.topic !== topic) return;
      if (m.event === 'phx_reply' && m.ref === '1') { ready = m.payload?.status === 'ok'; done?.(ready); done = null; }
      else if (m.event === 'broadcast') onMessage(m.payload.event, m.payload.payload);
      else if (m.event === 'phx_error' || m.event === 'phx_close') ws.close();
    };
    ws.onclose = () => {
      clearInterval(beat); ready = false; done?.(false); done = null;
      if (wanted) again = setTimeout(() => connect(onMessage), 2000);   // связь пропала: подключаемся заново
    };
  }

  return {
    // true — вошли в комнату
    join(code, onMessage) {
      this.leave(); topic = 'realtime:superbears-' + code; wanted = true;
      return new Promise(resolve => {
        const timer = setTimeout(() => resolve(false), 8000);
        connect(onMessage, ok => { clearTimeout(timer); resolve(ok); });
      });
    },
    send(event, payload) { if (ready) push('broadcast', { type:'broadcast', event, payload }); },
    leave() {
      wanted = false; ready = false; clearTimeout(again); clearInterval(beat);
      if (ws) { ws.onclose = ws.onmessage = ws.onopen = null; ws.close(); ws = null; }
    },
    get online() { return ready; }
  };
}
