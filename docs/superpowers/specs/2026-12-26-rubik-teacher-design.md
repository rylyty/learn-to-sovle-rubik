# Vietnamese Rubik's cube teacher: design

Items marked **(call)** are the designer's proposals. Everything else was stated or chosen by the parent.

## Intent

A 7-year-old boy saw another boy play with a Rubik's cube and wants to do it too. He is starting from zero. His parent sits with him when they have time, but **he mainly learns alone, so the page itself must be the teacher**. Success is him solving his own scrambled 3x3 without the page.

## Goals

- Teach a complete beginner method in small steps, on an iPad (11th gen), beside a real cube.
- Everything he sees and hears is in Vietnamese and works with very little reading.
- Catch mistakes while he learns, and give him a way out whenever he is stuck.
- Speak in his parent's recorded voice.

## Non-goals

Speed solving, other puzzles, accounts, timers or scores, phone layouts, entering or photographing his real cube's colors.

## Anti-goals (failure even if it works)

- He gets stuck alone with no way forward.
- He follows orders and finishes a cube without learning to do it again.
- He has to read paragraphs or letter codes such as R U R'.
- A mistake makes him feel he lost, or sends him back to the very beginning.

## Approaches considered

1. **Picture matching only.** Hands on the real cube at once, but the page cannot catch a wrong turn.
2. **Practice on screen, then the real cube. Chosen by the parent.** The page sees and corrects screen turns. Lessons are longer and it is more to build.
3. **Page reads his cube's colors.** Rarely stuck, but 54 stickers are tedious at 7 and he would obey rather than learn.

## Each lesson

Three stages, always in this order:

- **Xem (Watch):** the 3D cube shows the move slowly with a glowing arrow; the voice says one short sentence per step.
- **Thử (Try):** he does it on the screen cube. A right turn moves on. A wrong turn is gently undone with "Ồ, ngược chiều rồi! Con thử lại nhé." (or "Ồ, chưa đúng mặt rồi!" for the wrong side). After two misses on a step, the arrow and a ghost hand show the turn again **(call)**.
- **Khối của con (My cube):** he does it on his real cube. The page asks "Khối của con giống hình nào?" and he taps the matching picture to get the next move, repeating until his cube matches the goal picture. One choice is always "Không giống hình nào", which opens Stuck.

Always on screen: replay voice, Again, Stuck, Next. Try can be skipped with a small grown-up control only **(call)**. Finishing gives a star and a short celebration.

Screen layout (landscape first, portrait must also work **(call)**):

    ⭐⭐⭐☆☆☆☆☆☆     Bài 4: Dấu cộng trắng     🔊
                [ large 3D cube + glowing arrow ]
            👀 Xem  →  👆 Thử  →  🎲 Khối của con
    [ ◀ Xem lại ]        [ 🆘 Con bị kẹt ]        [ Tiếp ▶ ]

Touch: dragging on a sticker turns that layer; dragging beside the cube looks around it. In Try, only outer-face turns count.

## Naming the sides and showing direction

The parent asked for named sides and for arrows that show each move's direction. Every move is shown and spoken as **side + direction**: the side lights up with its Vietnamese name on it, an arrow on the cube points the way to turn, and the voice says both.

| Side | Name | Clockwise move | Opposite move |
|---|---|---|---|
| Right | Phải | `R`: "lên" (up) | `R'`: "xuống" (down) |
| Left | Trái | `L`: "xuống" (down) | `L'`: "lên" (up) |
| Top | Trên | `U`: "sang trái" (left) | `U'`: "sang phải" (right) |
| Bottom | Dưới | `D`: "sang phải" (right) | `D'`: "sang trái" (left) |
| Front | Trước | `F`: "nghiêng sang phải" (tilt right) | `F'`: "nghiêng sang trái" (tilt left) |
| Back | Sau | Named in lessons 1 and 2; no taught sequence turns it | |

- Directions describe what he sees from the front: the near edge of the top and bottom layers, and the top edge of the front side.
- **Names belong to positions, not colors.** "Phải" is always the side by his right hand, even after he turns the whole cube. Lesson 1 teaches the six names; lesson 2 practices name plus direction.
- A half turn shows the arrow with "x2" and is spoken "hai lần". Turning the whole cube uses a different, larger arrow around the cube and the words "Xoay cả khối", so he does not confuse it with turning one side.
- Whenever a side is to be turned, the cube is angled so that the side and its arrow are visible, but "Trước" always stays facing him.
- The letters in this document are for the builder and never appear on screen.

## Lesson path (call)

Yellow is on top from lesson 3 to 8; white is on top in lesson 9. Colors: white opposite yellow, green opposite blue, red opposite orange. With yellow on top and green in front, orange is on the right.

| # | Lesson | Goal | Taught as |
|---|---|---|---|
| 1 | Làm quen | The six side names; centers never move; edges have 2 colors, corners 3 | Tap-to-find game |
| 2 | Xoay | Turn each named side both ways | Hear the name and direction, follow the arrow |
| 3 | Bông hoa trắng | 4 white edges around the yellow center | Picture cases, no formula |
| 4 | Dấu cộng trắng | White cross matching side centers | Match edge to center, turn that side twice |
| 5 | Góc trắng | White layer done | Magic move, repeated 1, 3 or 5 times |
| 6 | Tầng giữa | Two layers done | Turn top away, magic move, turn the cube, mirror magic move (and its mirror image) |
| 7 | Dấu cộng vàng | Yellow cross on top | Tilt the front right, magic move, tilt the front left; up to 3 times |
| 8 | Về đúng nhà | Yellow edges, then corners, in their right places | Two new moves, taught as parts 8a and 8b |
| 9 | Hoàn thành! | Solved cube | Flip the cube; magic move twice, repeat until this corner is right, turn only the bottom, next corner |

A lesson aims for 5 to 10 minutes. Lessons 3, 5, 6, 8 and 9 split into parts with their own save point.

**Move sequences** (internal; never shown to him). All were checked in a cube simulator, including 150 random last layers solved from start to finish using lessons 7 to 9.

- Magic move ("chiêu thần kỳ"): `R U R' U'`. Mirror: `L' U' L U`.
- Middle edge going right: `U`, magic, `y`, mirror. Going left: `U'`, mirror, `y'`, magic.
- Yellow cross: `F`, magic, `F'`.
- Yellow edges (8a): `R U R' U R U2 R'`, with top turns to line up; at most 2 times.
- Yellow corners into place (8b): `U R U' L' U R' U' L`; the front-right-top corner stays; at most 3 times.
- Last corners (9): flip with `z2` (white on top), magic twice (2 or 4 times in total per corner) on the front-right-bottom corner, then `D`.

**Special warning in lesson 9:** the cube looks broken in the middle of the move. The page must say so before he starts ("Khối sẽ trông lộn xộn, đừng lo, con cứ làm tiếp nhé!"), have him complete it on screen first, and count repeats with him.

**Final challenge:** a full solve with three levels: arrows, then voice hints only, then no hints. The page asks him to scramble his cube himself.

## Stuck

Stuck shows pictures of his possible progress, from most finished to least, and asks which matches his cube: two layers done, white layer done, white cross, white flower, none. He continues from there, and "none" goes to the flower. If he is stuck in the same yellow-layer lesson three times, the page shows a card for a grown-up: a corner may have been twisted or a piece popped out, so the cube cannot be solved by turning. It explains how to check and fix it.

## Voice

- The parent records each sentence in a grown-up area, opened by holding a button for 3 seconds **(call)**. Each sentence shows its text with record, listen and redo, and a count of how many remain. Recording can stop and resume at any time.
- Expect 60 to 80 sentences. Reuse sentences between lessons to keep the number down.
- A sentence with no recording uses the iPad's Vietnamese voice; if there is none, text and pictures still carry the step.
- The page calls him "con", with short, warm sentences. It does not say "bố" or "mẹ". The parent reviews the full Vietnamese list before recording; all text lives in one easily edited file.
- Audio starts only after a tap (an iPad rule), so the page opens on a big "Bắt đầu" button.

## Where it lives, saving and privacy (call)

- A static web page on GitHub Pages from this public repository. The microphone requires a secure web address. Anyone with the address can open the page.
- **Recordings and progress never leave the iPad and never enter the repository.** No accounts, analytics or outside services. Nothing personal, such as his name, is in the page.
- Installed with "Add to Home Screen", and works offline afterwards. This matters because Safari can erase a website's saved data after about a week without use, and the Home Screen version keeps its own separate storage. The recording screen therefore asks the parent to install first, and says why.
- The grown-up area can save all recordings to a backup file and restore it.

## Testing

- Automated: turns and all lesson sequences; every picture case leads to its goal; random scrambles solved by the taught method; wrong-turn handling; every sentence has text; save, resume, backup and restore.
- Browser checks at iPad size in both orientations, with touch.
- On the real iPad, by the parent: recording, playback, Home Screen install and offline use. These cannot be fully proven elsewhere.

## Left to the builder

How the 3D cube is drawn, project structure, visual style (bright, friendly, large touch targets, colors easy to tell apart), animation speeds, exact sentence wording (subject to the parent's review), and picture cases per lesson. Outside code must be bundled, not loaded from other sites.
