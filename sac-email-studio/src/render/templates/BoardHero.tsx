/** Desktop hero, by board: each board's own compiled hero (Flash, Bump, and
 *  Bump 2's "ends today"). Typography and each photograph are separate edit
 *  targets; no hero is a flattened screenshot. A second requested hero reuses
 *  the board's layout while its brief copy (or a designer's edits) changes
 *  independently. */
import type { SheetAsset } from '../../sheet/types';
import { Flash } from './flash/BoardHero';
import { BumpHero } from './bump/Hero';
import { HeroEndsToday as Bump2HeroEndsToday } from './bump2/HeroEndsToday';

export function BoardHero({ asset, templateId }: {asset:SheetAsset;templateId:string}) {
  // Bump 2 only drafted its own "ends today" hero; the launch phase reuses
  // sc26_0060's hero wholesale -- same board, same measurements, no second
  // design for that phase to draw from instead.
  if (templateId === 'sc26_bump2')
    return asset.scope.phase === 'Ends Today'
      ? <Bump2HeroEndsToday asset={asset} />
      : <BumpHero asset={asset} />;
  return templateId === 'sc26_0060' ? <BumpHero asset={asset} />
    : <Flash asset={asset} />; // Flash template-specific hero component
}
