/**
 * 離線版會先開舊的，新版在背景下載。下載好以後：
 * 還在開始畫面就馬上換新；已經在玩就等到離開一分鐘以上、再回來時才換。
 * 回傳的函式在孩子按下開始時呼叫。
 */
export function keepFresh(): () => void {
  let playing = false;
  let ready = false;
  let leftAt = 0;
  const sw = 'serviceWorker' in navigator ? navigator.serviceWorker : null;
  if (sw?.controller) sw.addEventListener('controllerchange', () => { if (playing) ready = true; else location.reload(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { leftAt = Date.now(); return; }
    if (ready && Date.now() - leftAt > 60_000) { location.reload(); return; }
    void sw?.getRegistration().then((r) => r?.update()).catch(() => undefined); // 沒有網路時就用現在這一版
  });
  return () => { playing = true; };
}
