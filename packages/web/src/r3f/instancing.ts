import type * as THREE from 'three'

/**
 * <instancedMesh args> はgeometry/materialをJSX子要素で与える場合も
 * タプル型を要求するため、キャスト用ヘルパーを通す。
 */
export const instancedArgs = (
  count: number,
): [THREE.BufferGeometry, THREE.Material, number] =>
  [undefined, undefined, count] as unknown as [
    THREE.BufferGeometry,
    THREE.Material,
    number,
  ]
