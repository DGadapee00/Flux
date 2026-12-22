import { createDefineScene, term, total } from '@flux/shells/scene/lab.js';
import { defineLab } from '../labs/define.js';

export { term, total };
export const defineScene = createDefineScene(defineLab);
