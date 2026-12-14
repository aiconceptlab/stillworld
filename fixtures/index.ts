import { Adventure, type Genre, type Rect } from "../domain/schema.ts";
import { Plan, compile, roles, type Role } from "../domain/compile.ts";
import meta from "./assets.json" with { type: "json" };
import { fantasy, horror, comedy } from "./stories.ts";
export const genres: Genre[] = ["fantasy", "horror", "comedy"];
const boxes: Record<Genre, number[][]> = {
  fantasy: [
    [90, 625, 350, 783],
    [163, 802, 353, 923],
    [689, 107, 785, 539],
    [257, 427, 331, 612],
    [818, 207, 978, 732],
    [20, 185, 173, 730],
    [376, 136, 631, 689],
    [196, 472, 339, 769],
    [678, 405, 910, 777],
    [837, 345, 997, 622],
    [54, 201, 187, 715],
    [196, 439, 449, 748],
    [563, 178, 787, 678],
    [823, 91, 993, 370],
  ],
  horror: [
    [76, 550, 369, 707],
    [206, 186, 394, 515],
    [690, 545, 789, 932],
    [516, 482, 594, 588],
    [863, 257, 997, 705],
    [9, 104, 219, 829],
    [239, 188, 462, 808],
    [482, 117, 738, 455],
    [518, 452, 638, 613],
    [769, 102, 992, 837],
    [20, 96, 189, 696],
    [242, 448, 576, 707],
    [642, 398, 852, 709],
    [859, 552, 995, 748],
  ],
  comedy: [
    [43, 320, 203, 591],
    [10, 588, 179, 979],
    [652, 320, 852, 761],
    [363, 291, 662, 577],
    [844, 198, 989, 687],
    [11, 271, 162, 760],
    [306, 139, 554, 753],
    [591, 101, 760, 462],
    [625, 493, 733, 613],
    [790, 172, 979, 715],
    [9, 139, 167, 559],
    [421, 242, 588, 588],
    [639, 435, 866, 691],
    [235, 323, 378, 566],
  ],
};
export function fixturePlan(g: Genre) {
  const story = { fantasy, horror, comedy }[g];
  const objects = Object.fromEntries(
    roles.map((k, i) => {
      const [label, look, response = look, action = "Examine"] =
        story.objects[i];
      return [k, { label, look, response, action }];
    }),
  );
  const plan = Plan.parse({
    ...story,
    objects,
    rooms: story.rooms.map(([title, description]) => ({
      title,
      description,
      art: description,
    })),
    goals: story.goals.map(([name, description]) => ({ name, description })),
  });
  return plan;
}
export const samples = genres.map((g) => {
  const plan = fixturePlan(g);
  const bounds = Object.fromEntries(
    roles.map((k, i) => [
      k,
      {
        rect: boxes[g][i].map((x) => x / 1000) as Rect,
        confidence: 1,
        confirmed: true,
      },
    ]),
  );
  return compile(
    "book-" + g,
    g,
    plan,
    [0, 1, 2].map((n) => meta[(g + n) as keyof typeof meta]),
    bounds,
  );
});
export function sample(g: Genre): Adventure {
  return structuredClone(samples.find((s) => s.genre === g)!);
}
