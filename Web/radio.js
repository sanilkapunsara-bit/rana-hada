// Sinhala is the spoken language in both UI locales.
const lines = {
  welcome: [0, 6, "ගැමුණු කඳවුරට සාදරයෙන් පිළිගන්නවා. අද ඔබේ පළමු පුහුණු දිනයයි."],
  run: [0, 5, "මුලින්ම ශාරීරික පුහුණුව. සලකුණු පසු කරමින් දුවන්න."],
  jump: [0, 4, "දැන් බාධකය උඩින් පනින්න."],
  crawl: [0, 4, "බිම දිගා වෙලා දැල යටින් යන්න."],
  range: [0, 5, "හොඳයි. දැන් වෙඩි තැබීමේ පිටියට එන්න."],
  shoot: [0, 6, "දකුණු බොත්තම ඔබා ඉලක්කය ගන්න. වම් බොත්තමෙන් වෙඩි තියන්න."],
  reload: [0, 5, "දැන් ඔබේ අවියට නැවත පතරොම් පුරවන්න."],
  brief: [0, 6, "පුහුණුව අවසන්. ඔබේ පළමු මෙහෙයුම තනිවම කරන්න ඕනෑ."],
  find: [0, 5, "සතුරු කඳවුර හොයාගන්න. ඔබව දකින්න ඉඩ දෙන්න එපා."],
  scout: [0, 6, "දුරදක්නයෙන් බංකරය නිරීක්ෂණය කරන්න. මුරකරුවන් ගැන විමසිල්ලෙන් ඉන්න."],
  clear: [0, 5, "කඳවුර හඳුනා ගත්තා. දැන් බංකරය අත්පත් කරගන්න."],
  bunker: [0, 5, "බංකරයේ සලකුණු කළ තැනට පුපුරන ද්‍රව්‍ය සවි කරන්න."],
  tower: [0, 5, "ඊළඟ ඉලක්කය ගුවන් විදුලි කුලුන. ඒක අක්‍රිය කරන්න."],
  return: [0, 5, "ඉලක්ක දෙකම විනාශයි. දැන් ආපසු එන්න."],
  fail: [0, 4, "ඔබව දැකලා. නැවත උත්සාහ කරන්න."],
  end: [0, 5, "මෙහෙයුම සාර්ථකයි. ඔබ ඉතා හොඳින් වැඩ කළා."],
  takeoff: [1, 5, "ගැමුණු කඳවුරෙන් අපි දැන් පිටත් වෙනවා."],
  rope: [1, 5, "අපි ගොඩබැසීමේ ස්ථානයට ආවා. පහළට බහින්න සූදානම් වෙන්න."],
  land: [1, 4, "ඔබ දැන් බිමට බැහැලා ඉන්නේ. සුබ ගමන්."],
  rescue: [1, 5, "ඔබව පේනවා. අපි දැන් ආපහු කඳවුරට යමු."],
  follow: [2, 4, "අපි ඔබත් එක්ක ඉන්නවා. ඉස්සරහට යමු."],
  hide: [2, 4, "මම මෙතැන ආවරණයක් ගන්නම්."],
  contact: [2, 4, "ඉස්සරහ සතුරෙක් ඉන්නවා. පරිස්සමින්."],
  down: [2, 4, "දැන් මේ පැත්ත ආරක්ෂිතයි."],
  chat: [3, 5, "අද උදේ ඉඳන් හරිම නිශ්ශබ්දයි නේද?"],
  reply: [3, 4, "ඔව්. තව ටිකකින් මුරය මාරු වෙනවා."],
  noise: [3, 4, "ඒ සද්දෙ මොකක්ද? බලලා එන්නම්."],
  alert: [3, 4, "කවුරු හරි මෙතැන ඉන්නවා! සෝදිසි කරන්න!"],
};
export class Radio {
  constructor(game) {
    this.game = game;
    this.remaining = 0;
    this.buffers = {};
    const ctx = game.sound.ctx;
    if (ctx)
      for (const [key, [speaker]] of Object.entries(lines))
        if (speaker)
          fetch("./Sounds/si/" + key + ".mp3")
            .then((r) => r.arrayBuffer())
            .then((b) => ctx.decodeAudioData(b))
            .then((b) => (this.buffers[key] = b))
            .catch(() => {});
  }
  say(id, force = true) {
    if (!force && this.remaining > 0) return;
    this.source?.stop();
    this.source = null;
    const [speaker, len, line] = lines[id];
    this.text = line;
    this.who = ["පුහුණුකරු", "නියමුවරිය", "සගයා", "මුරකරු"][speaker];
    this.remaining = len;
    const ctx = this.game.sound.ctx,
      clip = this.buffers[id];
    if (clip && ctx) {
      this.source = ctx.createBufferSource();
      this.source.buffer = clip;
      this.source.connect(ctx.destination);
      this.source.start();
    }
  }
}
