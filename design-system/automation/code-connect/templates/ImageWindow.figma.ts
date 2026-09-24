// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-3040
// source=design-system/automation/runtime/components.ts
// component=ImageWindow
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Shape", {"Rectangle": "Rectangle", "Rounded": "Rounded", "Stepped": "Stepped"})
const p1 = instance.getEnum("Treatment", {"Plain": "Plain", "Graphic": "Graphic"})
const c0 = instance.findInstance("Photo")
const s0 = c0 && c0.type === 'INSTANCE' ? c0.executeTemplate().example : undefined
const c1 = instance.findInstance("Stepped Photo")
const s1 = c1 && c1.type === 'INSTANCE' ? c1.executeTemplate().example : undefined
export default {
  example: figma.code`ImageWindow({
    "Shape": ${JSON.stringify(p0)},
    "Treatment": ${JSON.stringify(p1)}
  }, {
    ${s0 ? figma.code`"Photo": ${s0},` : ''}
    ${s1 ? figma.code`"Stepped Photo": ${s1},` : ''}
  })`,
  id: "sac-imagewindow",
  imports: ["import { ImageWindow } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
