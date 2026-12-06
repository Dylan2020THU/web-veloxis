const menuToggle = document.querySelector('#menu-toggle');
const navigation = document.querySelector('#site-nav');

function setMenu(open) {
  navigation.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
}

menuToggle.addEventListener('click', () => {
  setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
});

navigation.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenu(false));
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
    setMenu(false);
    menuToggle.focus();
  }
});

const plan = document.querySelector('#plan');
document.querySelectorAll('[data-dialog]').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const dialog = document.getElementById(trigger.dataset.dialog);
    const menuWasOpen = navigation.classList.contains('is-open');
    if (dialog.id === 'contact') plan.value = trigger.dataset.plan || '还没决定';
    setMenu(false);
    if (menuWasOpen && navigation.contains(trigger)) menuToggle.focus();
    dialog.showModal();
  });
});

const questions = [
  '这张照片是在什么地方、什么时候拍的？',
  '照片里那几个人是谁？谁站在镜头后面？',
  '那天发生过一件什么事，让您到现在还记得？',
  '如果再回到当时，您最想对照片里的谁说一句什么？',
];
const question = document.querySelector('#question');
let questionIndex = 0;

document.querySelector('#question-next').addEventListener('click', () => {
  questionIndex = (questionIndex + 1) % questions.length;
  question.textContent = questions[questionIndex];
});

const interview = document.querySelector('#interview');
const recordStart = document.querySelector('#record-start');
const recordStop = document.querySelector('#record-stop');
const recordStatus = document.querySelector('#record-status');
const recordResult = document.querySelector('#record-result');
const audio = document.querySelector('#record-audio');
const download = document.querySelector('#record-download');
let recorder;
let recordingUrl;
let permissionRequest = 0;

recordStart.addEventListener('click', async () => {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    recordStatus.textContent = '录音需要支持麦克风的浏览器，并通过 HTTPS 或本机地址打开。提问卡仍可使用。';
    return;
  }

  const requestId = ++permissionRequest;
  recordStart.disabled = true;
  recordStatus.textContent = '请在浏览器提示中允许使用麦克风。';
  let stream;

  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (requestId !== permissionRequest || !interview.open) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    const capture = new MediaRecorder(stream);
    const chunks = [];
    capture.addEventListener('dataavailable', (event) => {
      if (event.data.size) chunks.push(event.data);
    });
    capture.addEventListener('stop', () => {
      stream.getTracks().forEach((track) => track.stop());
      recorder = undefined;
      recordStop.hidden = true;
      recordStart.hidden = false;
      recordStart.disabled = false;

      if (!chunks.length) {
        recordResult.hidden = !recordingUrl;
        recordStatus.textContent = '这一段没有录到声音，可以再试一次。';
        return;
      }

      const type = chunks[0].type || capture.mimeType;
      if (recordingUrl) URL.revokeObjectURL(recordingUrl);
      recordingUrl = URL.createObjectURL(new Blob(chunks, { type }));
      const extension = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
      audio.src = recordingUrl;
      download.href = recordingUrl;
      download.download = `family-story.${extension}`;
      recordResult.hidden = false;
      recordStatus.textContent = '录音已完成，可以回听或下载。';
    }, { once: true });

    capture.start();
    recorder = capture;
    recordStart.hidden = true;
    recordStop.hidden = false;
    recordResult.hidden = true;
    audio.pause();
    recordStatus.textContent = '录音中，讲完后点击「结束录音」。';
  } catch {
    stream?.getTracks().forEach((track) => track.stop());
    if (requestId !== permissionRequest) return;
    recordStart.disabled = false;
    recordStatus.textContent = '暂时无法使用麦克风。您可以检查浏览器权限，或继续用提问卡聊天。';
  }
});

function stopRecording() {
  if (recorder?.state === 'recording') recorder.stop();
}

recordStop.addEventListener('click', stopRecording);
interview.addEventListener('close', () => {
  permissionRequest += 1;
  stopRecording();
  audio.pause();
  if (!recorder && recordStart.disabled) {
    recordStart.disabled = false;
    recordStatus.textContent = '录音保存在当前页面，刷新前请先下载。';
  }
});

const contactForm = document.querySelector('#contact-form');
const message = document.querySelector('#message');
message.addEventListener('input', () => message.setCustomValidity(''));

contactForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const note = message.value.trim();
  if (!note) {
    message.setCustomValidity('请简要填写您想记录的内容。');
    message.reportValidity();
    return;
  }
  const subject = encodeURIComponent(`康养赋能｜家庭服务咨询｜${plan.value}`);
  const body = encodeURIComponent(`意向服务：${plan.value}\n\n${note}`);
  window.location.href = `mailto:dylanzhang@veloxisai.com?subject=${subject}&body=${body}`;
});
