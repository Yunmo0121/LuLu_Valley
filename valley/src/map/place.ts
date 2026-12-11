import type { Area } from './tmx';

// Shift a building's picture and shapes together. Each building keeps its shapes as
// measured on its picture; the second valley moved them, and this says by how much.
export const moved = <T extends { x: number; y: number }>(thing: T, dx: number, dy: number): T => ({ ...thing, x: thing.x + dx, y: thing.y + dy });
export const movedAll = (areas: Area[], dx: number, dy: number): Area[] => areas.map((a) => moved(a, dx, dy));
