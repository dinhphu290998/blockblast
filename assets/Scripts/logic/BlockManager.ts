export type Shape = number[][];

export interface Block {
  id: string;
  shape: Shape;
  colorId: number;
}

// Shapes copied from original React code (shapes array)
export const SHAPES: Shape[] = [
  // 1. Chấm 1x1
  [[1]],
  // 2. Đường thẳng 2, 3, 4, 5
  [[1, 1]],
  [[1], [1]],
  [[1, 1, 1]],
  [[1], [1], [1]],
  [[1, 1, 1, 1]],
  [[1], [1], [1], [1]],
  [[1, 1, 1, 1, 1]],
  [[1], [1], [1], [1], [1]],
  // 3. Khối vuông
  [[1, 1], [1, 1]], // 2x2
  [[1, 1, 1], [1, 1, 1], [1, 1, 1]], // 3x3
  // 4. Khối chữ L nhỏ (2x2)
  [[1, 1], [1, 0]],
  [[1, 1], [0, 1]],
  [[1, 0], [1, 1]],
  [[0, 1], [1, 1]],
  // 5. Khối chữ L lớn (3x3)
  [[1, 1, 1], [1, 0, 0], [1, 0, 0]],
  [[1, 1, 1], [0, 0, 1], [0, 0, 1]],
  [[1, 0, 0], [1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [0, 0, 1], [1, 1, 1]],
  // 6. Khối chữ T
  [[1, 1, 1], [0, 1, 0], [0, 1, 0]], // T lộn ngược
  [[0, 1, 0], [1, 1, 1]], // T bình thường
  [[1, 0], [1, 1], [1, 0]], // T trái
  [[0, 1], [1, 1], [0, 1]], // T phải
  // 7. Khối Zig‑Zag (Z và S)
  [[1, 1, 0], [0, 1, 1]], // Z ngang
  [[0, 1], [1, 1], [1, 0]], // Z dọc
  [[0, 1, 1], [1, 1, 0]], // S ngang
  [[1, 0], [1, 1], [0, 1]], // S dọc
  // 8. Khối dấu cộng (+)
  [[0, 1, 0], [1, 1, 1], [0, 1, 0]],
  // 9. Khối chéo (Diagonal)
  [[1, 0], [0, 1]], // Chéo trái‑phải 2 ô
  [[0, 1], [1, 0]], // Chéo phải‑trái 2 ô
  // 10. Khối chữ U / C (3 ô trống 1 bên)
  [[1, 1], [1, 0], [1, 1]], // Chữ C (mở phải)
  [[1, 1], [0, 1], [1, 1]], // Chữ C ngược (mở trái)
  [[1, 0, 1], [1, 1, 1]], // Chữ U (mở trên)
  [[1, 1, 1], [1, 0, 1]], // Chữ U ngược (mở dưới)
  // 11. Khối chữ L vừa (3x2 và 2x3)
  [[1, 0], [1, 0], [1, 1]],
  [[0, 1], [0, 1], [1, 1]],
  [[1, 1], [1, 0], [1, 0]],
  [[1, 1], [0, 1], [0, 1]],
  [[1, 1, 1], [1, 0, 0]],
  [[1, 1, 1], [0, 0, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
  // 12. Đường chéo 3 ô
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]], // Chéo trái‑phải 3 ô
  [[0, 0, 1], [0, 1, 0], [1, 0, 0]]  // Chéo phải‑trái 3 ô
];

/**
 * Utility to generate a random block.
 */
export function generateRandomBlock(): Block {
  const id = Math.random().toString(36).substr(2, 9);
  const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  const colorId = Math.floor(Math.random() * 7) + 1; // 1‑7 colors
  return { id, shape, colorId };
}

/**
 * Generate an array of N random blocks.
 */
export function generateBlocks(count: number = 3): Block[] {
  return Array.from({ length: count }).map(() => generateRandomBlock());
}
