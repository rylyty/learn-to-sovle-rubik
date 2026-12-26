// A small still cube showing one position.
import { applyAlg, solved, YELLOW_UP } from '../cube/cube.js';
import { createView } from '../cube/view.js';

export function showPicture(container, picture, hold = 'yellowUp') {
  const view = createView(container, { still: true });
  const base = hold === 'whiteUp' ? solved() : YELLOW_UP;
  view.setCube(applyAlg(base, picture.setup), { focus: picture.focus, marks: picture.marks, crosses: picture.crosses });
  view.aim(picture.aim);
  return view;
}
