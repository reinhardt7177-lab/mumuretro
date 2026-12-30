// Say what went wrong and offer a retry even if a 3D module cannot start.
const overlay = document.getElementById('load');
const recovery = document.getElementById('recovery');
const message = overlay.querySelector('small');
document.getElementById('lane').after(overlay.querySelector('.by').cloneNode(true));
recovery.querySelector('button').addEventListener('click', () => location.reload());
function explain(text, fatal = false) {
  if (fatal) overlay.dataset.failed = 'true';
  message.textContent = text;
  recovery.hidden = false;
  overlay.hidden = false;
}
const slow = setTimeout(() => {
  if(!overlay.hidden)explain('아직 준비 중이에요. 기다리거나 다시 열 수 있어요.');
}, 25000);
document.getElementById('view').addEventListener('webglcontextlost', () => {
  clearTimeout(slow);
  explain('3D 화면 연결이 끊겼어요. 게임을 다시 열어 주세요.', true);
});
try {
  await import('./play.js');
} catch (error) {
  console.error('[무무 행성]', error);
  explain('시작하지 못했어요. 인터넷 연결과 브라우저의 그래픽 가속을 확인해 주세요.', true);
} finally {
  clearTimeout(slow);
}
