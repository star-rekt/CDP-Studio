import { part, type Part } from "./parts";

export interface OfferAmountProps {
  "Value"?: string;
  "Unit"?: string;
  "Show unit"?: boolean;
  "Size"?: "L" | "XL";
  "Tone"?: "Ink" | "Cream";
}
export function OfferAmount(props: OfferAmountProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Offer/Amount", props, children);
}

export interface GraphicArrowArrow01Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicArrowArrow01(props: GraphicArrowArrow01Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Arrow/arrow-01", props, children);
}

export interface GraphicArrowArrow02Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicArrowArrow02(props: GraphicArrowArrow02Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Arrow/arrow-02", props, children);
}

export interface GraphicArrowArrow05Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicArrowArrow05(props: GraphicArrowArrow05Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Arrow/arrow-05", props, children);
}

export interface GraphicArrowArrow07Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicArrowArrow07(props: GraphicArrowArrow07Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Arrow/arrow-07", props, children);
}

export interface GraphicArrowArrow09Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicArrowArrow09(props: GraphicArrowArrow09Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Arrow/arrow-09", props, children);
}

export interface GraphicArrowArrow12Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicArrowArrow12(props: GraphicArrowArrow12Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Arrow/arrow-12", props, children);
}

export interface GraphicArrowArrow14Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicArrowArrow14(props: GraphicArrowArrow14Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Arrow/arrow-14", props, children);
}

export interface GraphicArrowArrow16Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicArrowArrow16(props: GraphicArrowArrow16Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Arrow/arrow-16", props, children);
}

export interface GraphicCircleCircle1Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicCircleCircle1(props: GraphicCircleCircle1Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Circle/circle-1", props, children);
}

export interface GraphicCircleCircle2Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicCircleCircle2(props: GraphicCircleCircle2Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Circle/circle-2", props, children);
}

export interface GraphicCircleCircle3Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicCircleCircle3(props: GraphicCircleCircle3Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Circle/circle-3", props, children);
}

export interface GraphicUnderlineLine1Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicUnderlineLine1(props: GraphicUnderlineLine1Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Underline/line-1", props, children);
}

export interface GraphicUnderlineLine2Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicUnderlineLine2(props: GraphicUnderlineLine2Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Underline/line-2", props, children);
}

export interface GraphicUnderlineLine3Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicUnderlineLine3(props: GraphicUnderlineLine3Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Underline/line-3", props, children);
}

export interface GraphicUnderlineLine4Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicUnderlineLine4(props: GraphicUnderlineLine4Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Underline/line-4", props, children);
}

export interface GraphicUnderlineLine5Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicUnderlineLine5(props: GraphicUnderlineLine5Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Underline/line-5", props, children);
}

export interface GraphicBrushBrushStripProps {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicBrushBrushStrip(props: GraphicBrushBrushStripProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Brush/brush-strip", props, children);
}

export interface GraphicPaperTornPaperWideProps {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicPaperTornPaperWide(props: GraphicPaperTornPaperWideProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Paper/torn-paper-wide", props, children);
}

export interface GraphicPaperTornPaperTallProps {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicPaperTornPaperTall(props: GraphicPaperTornPaperTallProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Paper/torn-paper-tall", props, children);
}

export interface GraphicBurstBurst01Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicBurstBurst01(props: GraphicBurstBurst01Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Burst/burst-01", props, children);
}

export interface GraphicBurstBurst02Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicBurstBurst02(props: GraphicBurstBurst02Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Burst/burst-02", props, children);
}

export interface GraphicContourStep3Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicContourStep3(props: GraphicContourStep3Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Contour/Step-3", props, children);
}

export interface GraphicContourStep6Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicContourStep6(props: GraphicContourStep6Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Contour/Step-6", props, children);
}

export interface GraphicContourArch3Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicContourArch3(props: GraphicContourArch3Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Contour/Arch-3", props, children);
}

export interface GraphicContourArch6Props {
  "Color"?: "Ink" | "Cream" | "Orange" | "Green";
}
export function GraphicContourArch6(props: GraphicContourArch6Props = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Graphic/Contour/Arch-6", props, children);
}

export interface ImageSteppedWindowProps {
  "Outline"?: "None" | "Green" | "Orange";
}
export function ImageSteppedWindow(props: ImageSteppedWindowProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Image/SteppedWindow", props, children);
}

export interface TextureTopoProps {
  "Strength"?: "Subtle" | "Full";
}
export function TextureTopo(props: TextureTopoProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Texture/Topo", props, children);
}

export interface OfferCopyProps {
  "Text"?: string;
  "Role"?: "Prefix" | "Suffix" | "Qualifier" | "Date" | "Support";
  "Tone"?: "Ink" | "Cream";
}
export function OfferCopy(props: OfferCopyProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Offer/Copy", props, children);
}

export interface PromoCouponProps {
  "Prefix"?: string;
  "Show prefix"?: boolean;
  "Code"?: string;
  "Layout"?: "Inline" | "Stacked";
  "Tone"?: "Ink" | "Cream";
}
export function PromoCoupon(props: PromoCouponProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Promo/Coupon", props, children);
}

export interface PromoUrgencyProps {
  "Label"?: string;
  "Treatment"?: "PlainInk" | "PlainCream" | "OrangeRibbon" | "GreenRibbon";
}
export function PromoUrgency(props: PromoUrgencyProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Promo/Urgency", props, children);
}

export interface PromoCTAProps {
  "Label"?: string;
  "Show icon"?: boolean;
  "Treatment"?: "Ink" | "Orange" | "Cream";
}
export function PromoCTA(props: PromoCTAProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Promo/CTA", props, children);
}

export interface OfferLockupProps {
  "Show prefix"?: boolean;
  "Show qualifier"?: boolean;
  "Show emphasis"?: boolean;
  "Layout"?: "Stacked" | "Inline";
  "Tone"?: "Ink" | "Cream";
}
export function OfferLockup(props: OfferLockupProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Offer/Lockup", props, children);
}

export interface PromoMessageProps {
  "Show urgency"?: boolean;
  "Show support"?: boolean;
  "Show coupon"?: boolean;
  "Show dates"?: boolean;
  "Show CTA"?: boolean;
  "Align"?: "Left" | "Center";
  "Tone"?: "Ink" | "Cream";
}
export function PromoMessage(props: PromoMessageProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Promo/Message", props, children);
}

export interface BrandLogoProps {
  "Tone"?: "Ink" | "Cream";
  "Size"?: "Small" | "Large";
}
export function BrandLogo(props: BrandLogoProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Brand/Logo", props, children);
}

export interface UtilityDividerProps {
  "Treatment"?: "Rule" | "Brush" | "TornPaper";
  "Tone"?: "Ink" | "Cream";
}
export function UtilityDivider(props: UtilityDividerProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Utility/Divider", props, children);
}

export interface ImageAssetProps {
  "Fit"?: "Fill" | "Contain";
  "Tone"?: "Photo" | "Tinted";
}
export function ImageAsset(props: ImageAssetProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Image/Asset", props, children);
}

export interface ImageWindowProps {
  "Shape"?: "Rectangle" | "Rounded" | "Stepped";
  "Treatment"?: "Plain" | "Graphic";
}
export function ImageWindow(props: ImageWindowProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Image/Window", props, children);
}

export interface TileProps {
  "Label"?: string;
  "Support"?: string;
  "Show support"?: boolean;
  "Kind"?: "Category" | "Brand" | "Product";
  "Treatment"?: "Photo" | "AssetSlot" | "Dark";
}
export function Tile(props: TileProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Tile", props, children);
}

export interface BadgeProps {
  "Label"?: string;
  "Redemption"?: string;
  "Context"?: "PLP" | "PDP" | "CPLP";
  "Tone"?: "Ink" | "Orange";
}
export function Badge(props: BadgeProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Badge", props, children);
}

export interface GridProps {
  "Heading"?: string;
  "Content"?: "Categories" | "Brands" | "Products";
  "Columns"?: "2" | "3" | "6";
}
export function Grid(props: GridProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Grid", props, children);
}

export interface LayoutCompositionProps {
  "Direction"?: "Collage" | "PhotoLed" | "GraphicLed";
  "Tone"?: "Ink" | "Cream";
}
export function LayoutComposition(props: LayoutCompositionProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Layout/Composition", props, children);
}

export interface ChannelSiteModuleProps {
  "Headline"?: string;
  "Code and dates"?: string;
  "Placement"?: "Hero" | "GT" | "CB" | "CPLP";
  "State"?: "Launch" | "EndsToday";
}
export function ChannelSiteModule(props: ChannelSiteModuleProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Channel/Site Module", props, children);
}

export interface ChannelEmailModuleProps {
  "Top banner"?: string;
  "Section"?: "Hero" | "CategoryGrid" | "BrandGrid" | "ProductRecs";
  "Phase"?: "Launch" | "Sustain" | "Urgency";
}
export function ChannelEmailModule(props: ChannelEmailModuleProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Channel/Email Module", props, children);
}

export interface ChannelSocialProps {
  "Format"?: "Square" | "Portrait" | "Story";
  "Direction"?: "PhotoLed" | "GraphicLed";
}
export function ChannelSocial(props: ChannelSocialProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Channel/Social", props, children);
}

export interface ChannelEmailSequenceProps {
  "Show Module A"?: boolean;
  "Send"?: "Launch" | "Sustain" | "EndsTomorrow" | "EndsToday" | "FinalHours";
}
export function ChannelEmailSequence(props: ChannelEmailSequenceProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Channel/Email Sequence", props, children);
}

export interface ChannelTextLinkProps {
  "Copy"?: string;
  "Destination"?: string;
  "Channel"?: "Affiliate" | "SocialCopy";
}
export function ChannelTextLink(props: ChannelTextLinkProps = {}, children: Record<string, Part> = {}): Part {
  return part("SC/v1/Channel/Text Link", props, children);
}

export function GalleryAutumnTrailBackpacker(): Part {
  return part("SC/v1/Image/Library/gallery-3-3");
}

export function GalleryForestBasecamp(): Part {
  return part("SC/v1/Image/Library/gallery-35-7");
}

export function GallerySkierOnOpenSnow(): Part {
  return part("SC/v1/Image/Library/gallery-113-2");
}

export function GallerySnowDayPortrait(): Part {
  return part("SC/v1/Image/Library/gallery-113-3");
}

export function GalleryTrailLayersWithFriends(): Part {
  return part("SC/v1/Image/Library/gallery-62-3");
}

export function GalleryTravelLayersByTheHarbour(): Part {
  return part("SC/v1/Image/Library/gallery-288-3");
}

export function GalleryPackedForAColdMorning(): Part {
  return part("SC/v1/Image/Library/gallery-288-9");
}

export function GalleryCabinDelivery(): Part {
  return part("SC/v1/Image/Library/gallery-389-22");
}
