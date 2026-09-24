// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-3920
// source=design-system/automation/runtime/components.ts
// component=Grid
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getString("Heading")
const p1 = instance.getEnum("Content", {"Categories": "Categories", "Brands": "Brands", "Products": "Products"})
const p2 = instance.getEnum("Columns", {"2": "2", "3": "3", "6": "6"})
const c0 = instance.findInstance("Item 1")
const s0 = c0 && c0.type === 'INSTANCE' ? c0.executeTemplate().example : undefined
const c1 = instance.findInstance("Item 2")
const s1 = c1 && c1.type === 'INSTANCE' ? c1.executeTemplate().example : undefined
const c2 = instance.findInstance("Item 3")
const s2 = c2 && c2.type === 'INSTANCE' ? c2.executeTemplate().example : undefined
const c3 = instance.findInstance("Item 4")
const s3 = c3 && c3.type === 'INSTANCE' ? c3.executeTemplate().example : undefined
const c4 = instance.findInstance("Item 5")
const s4 = c4 && c4.type === 'INSTANCE' ? c4.executeTemplate().example : undefined
const c5 = instance.findInstance("Item 6")
const s5 = c5 && c5.type === 'INSTANCE' ? c5.executeTemplate().example : undefined
const c6 = instance.findInstance("CTA")
const s6 = c6 && c6.type === 'INSTANCE' ? c6.executeTemplate().example : undefined
export default {
  example: figma.code`Grid({
    "Heading": ${JSON.stringify(p0)},
    "Content": ${JSON.stringify(p1)},
    "Columns": ${JSON.stringify(p2)}
  }, {
    ${s0 ? figma.code`"Item 1": ${s0},` : ''}
    ${s1 ? figma.code`"Item 2": ${s1},` : ''}
    ${s2 ? figma.code`"Item 3": ${s2},` : ''}
    ${s3 ? figma.code`"Item 4": ${s3},` : ''}
    ${s4 ? figma.code`"Item 5": ${s4},` : ''}
    ${s5 ? figma.code`"Item 6": ${s5},` : ''}
    ${s6 ? figma.code`"CTA": ${s6},` : ''}
  })`,
  id: "sac-grid",
  imports: ["import { Grid } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
