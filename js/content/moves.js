// How a move is named out loud: side + direction. Names belong to positions, not colors.
export const FACE_NAMES = { R: 'Phải', L: 'Trái', U: 'Trên', D: 'Dưới', F: 'Trước', B: 'Sau' };

const IDS = {
  R: 'move.right.up', "R'": 'move.right.down', "L'": 'move.left.up', L: 'move.left.down',
  U: 'move.top.left', "U'": 'move.top.right', D: 'move.bottom.right', "D'": 'move.bottom.left',
  F: 'move.front.right', "F'": 'move.front.left', y: 'move.whole.left', "y'": 'move.whole.right', z2: 'move.whole.flip',
};

export function moveSentenceIds(move) {
  if (IDS[move]) return [IDS[move]];
  if (move.endsWith('2') && IDS[move[0]]) return [IDS[move[0]], 'move.twice'];
  throw new Error(`No sentence for move ${move}`);
}
