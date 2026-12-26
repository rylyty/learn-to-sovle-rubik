// Records one sentence at a time and lets go of the microphone after each.
export class RecorderError extends Error {
  constructor(code) { super(code); this.code = code; }
}
const TYPES = ['audio/mp4', 'audio/webm']; // mp4 first: the iPad records and plays it

export function createRecorder() {
  let stream = null, recorder = null, chunks = [], session = 0;
  const release = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; recorder = null; };

  return {
    async start() {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new RecorderError('unsupported');
      const mine = ++session;
      let opened;
      try { opened = await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch (e) { throw new RecorderError(e.name === 'NotAllowedError' ? 'denied' : 'unsupported'); }
      if (mine !== session) { opened.getTracks().forEach(t => t.stop()); throw new RecorderError('cancelled'); }
      stream = opened;
      chunks = [];
      try {
        const type = TYPES.find(t => MediaRecorder.isTypeSupported(t));
        recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
        recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        recorder.start();
      } catch { release(); throw new RecorderError('unsupported'); }
    },
    stop() {
      return new Promise((resolve, reject) => {
        if (!recorder) { reject(new RecorderError('unsupported')); return; }
        const finish = () => {
          const type = recorder?.mimeType || TYPES[0];
          release();
          const blob = new Blob(chunks, { type });
          if (blob.size) resolve(blob); else reject(new RecorderError('empty'));
        };
        if (recorder.state === 'inactive') { finish(); return; } // the iPad ended it by itself
        recorder.onstop = finish;
        recorder.stop();
      });
    },
    cancel() { session++; release(); },
  };
}
