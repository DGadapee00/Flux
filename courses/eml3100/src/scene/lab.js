import { createDefineScene, term, total } from '@flux/shells/scene/lab.js';
import { defineScene3d } from '../labs/define.js';

export { term, total };
export const defineScene = createDefineScene(defineScene3d);
