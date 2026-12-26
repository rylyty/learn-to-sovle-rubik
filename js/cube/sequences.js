// The sequences the lessons teach. Letters are for code only; he never sees them.
export const MAGIC = "R U R' U'";
export const MIRROR = "L' U' L U";
export const MIDDLE_RIGHT = `U ${MAGIC} y ${MIRROR}`;
export const MIDDLE_LEFT = `U' ${MIRROR} y' ${MAGIC}`;
export const YELLOW_CROSS = `F ${MAGIC} F'`;
export const YELLOW_EDGES = "R U R' U R U2 R'";
export const YELLOW_CORNERS = "U R U' L' U R' U' L";
export const TWIST = `${MAGIC} ${MAGIC}`;
