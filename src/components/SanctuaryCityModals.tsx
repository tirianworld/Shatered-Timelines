import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpCircle,
  Clock,
  Hammer,
  Move,
  Shield,
  Sparkles,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  ALL_SANCTUARY_PLOTS,
  BUILDABLE_CATALOG_ORDER,
  FARM_SPECIES,
  FARM_SPECIES_ORDER,
  SANCTUARY_BUILDINGS,
  SANCTUARY_RESOURCE_META,
  computeAccumulatedYield,
  formatCountdownSeconds,
  getBuildingLevelCosts,
  type FarmSpeciesId,
  type PlacedBuildingState,
  type SanctuaryBuildingCategory,
  type SanctuaryBuildingId,
  type SanctuaryMaterials,
} from '../data/sanctuaryCityData';
import { SanctuaryBuildingVisual } from './SanctuaryBuildingVisual';
import { sound } from '../services/soundService';

const WoodCornerRivets: React.FC<{ offsetClass?: string }> = ({ offsetClass = 'inset-[5px]' }) => (
  <div aria-hidden="true" className={`pointer-events-none absolute ${offsetClass} z-20`}>
    <span className="absolute top-0 left-0 w-[6px] h-[6px] rounded-full border bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#854D0E] border-[#240F04] shadow-[0_1px_1px_rgba(0,0,0,0.75)]" />
    <span className="absolute top-0 right-0 w-[6px] h-[6px] rounded-full border bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#854D0E] border-[#240F04] shadow-[0_1px_1px_rgba(0,0,0,0.75)]" />
    <span className="absolute bottom-0 left-0 w-[6px] h-[6px] rounded-full border bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#854D0E] border-[#240F04] shadow-[0_1px_1px_rgba(0,0,0,0.75)]" />
    <span className="absolute bottom-0 right-0 w-[6px] h-[6px] rounded-full border bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#854D0E] border-[#240F04] shadow-[0_1px_1px_rgba(0,0,0,0.75)]" />
  </div>
);

interface BuildingInspectorModalProps {
  building: PlacedBuildingState;
  hallLevel: number;
  gold: number;
  astralShards: number;
  materials: SanctuaryMaterials;
  now: number;
  onClose: () => void;
  onCollect: (instanceId: string) => void;
  onUpgrade: (instanceId: string) => void;
  onSpeedUp: (instanceId: string) => void;
  onEnterPortal: (tab: NonNullable<(typeof SANCTUARY_BUILDINGS)[SanctuaryBuildingId]['routeTab']>) => void;
  onStartMove: (instanceId: string) => void;
  onSelectFarmSpecies: (instanceId: string, species: FarmSpeciesId) => void;
  onUnlockFarmSpecies: (instanceId: string, species: FarmSpeciesId) => void;
  onDemolish: (instanceId: string) => void;
}

export const BuildingInspectorModal: React.FC<BuildingInspectorModalProps> = ({
  building,
  hallLevel,
  gold,
  astralShards,
  materials,
  now,
  onClose,
  onCollect,
  onUpgrade,
  onSpeedUp,
  onEnterPortal,
  onStartMove,
  onSelectFarmSpecies,
  onUnlockFarmSpecies,
  onDemolish,
}) => {
  const [confirmDemolish, setConfirmDemolish] = useState(false);
  const def = SANCTUARY_BUILDINGS[building.buildingId];
  const plot = ALL_SANCTUARY_PLOTS.find((p) => p.id === building.plotId);

  const curIdx = Math.max(0, Math.min(def.maxLevel - 1, building.level - 1));
  const isMaxLevel = building.level >= def.maxLevel;
  const nextIdx = building.level;

  const isUnderConstruction =
    typeof building.constructionEndsAt === 'number' && building.constructionEndsAt > now;
  const remainingSec = isUnderConstruction
    ? Math.max(0, (building.constructionEndsAt! - now) / 1000)
    : 0;

  const curPop = def.populationByLevel[curIdx] ?? 0;
  const nextPop = !isMaxLevel ? def.populationByLevel[nextIdx] ?? curPop : curPop;
  const curValor = def.valorByLevel[curIdx] ?? 0;
  const nextValor = !isMaxLevel ? def.valorByLevel[nextIdx] ?? curValor : curValor;

  const curRate = def.production?.perMinuteByLevel[curIdx] ?? 0;
  const nextRate = !isMaxLevel && def.production ? def.production.perMinuteByLevel[nextIdx] ?? curRate : curRate;

  const yieldInfo = computeAccumulatedYield(building, now);
  const resourceMeta = def.production ? SANCTUARY_RESOURCE_META[def.production.resource] : null;

  const nextHallReq = !isMaxLevel ? def.requiredHallByLevel[nextIdx] ?? 1 : 1;
  const upgradeCosts = !isMaxLevel
    ? getBuildingLevelCosts(building.buildingId, nextIdx)
    : { gold: 0, wood: 0, stone: 0 };
  const upgradeDuration = !isMaxLevel ? def.buildSecondsByLevel[nextIdx] ?? 0 : 0;
  const hallOk = hallLevel >= nextHallReq;
  const goldOk = gold >= upgradeCosts.gold;
  const woodOk = materials.wood >= upgradeCosts.wood;
  const stoneOk = materials.stone >= upgradeCosts.stone;
  const resourcesOk = goldOk && woodOk && stoneOk;

  // Instant speedup: free if <= 3s left, else Memory Crystals (Cristales del Recuerdo)
  const speedUpCost = remainingSec <= 3 ? 0 : Math.max(1, Math.ceil(remainingSec * 0.4));
  const canSpeedUp = speedUpCost === 0 || astralShards >= speedUpCost;

  const canMove = building.buildingId !== 'castillo';
  const canDemolish =
    building.buildingId !== 'castillo' &&
    building.buildingId !== 'gran_forja_enana' &&
    building.buildingId !== 'taberna' &&
    building.buildingId !== 'herreria' &&
    building.buildingId !== 'sede_orden';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={def.name}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.playSFX('click');
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[366px] max-h-[86vh] rounded-[16px] border-[3px] border-[#240F04] mat-wood-oak bg-[#4A2511] shadow-[inset_0_2px_0_#7C4623,0_14px_30px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden"
      >
        <WoodCornerRivets />

        {/* Close crimson wax seal */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            onClose();
          }}
          aria-label="Cerrar"
          className="absolute top-2.5 right-2.5 z-30 w-8 h-8 rounded-full border-2 border-[#2A0B07] mat-crimson bg-[#B93829] hover:bg-[#CE4130] text-[#FEF3C7] flex items-center justify-center shadow-[inset_0_1px_0_#FCA5A5,0_2px_4px_rgba(0,0,0,0.65)] cursor-pointer hover:scale-105 active:scale-90 transition-transform"
        >
          <X className="w-4 h-4 stroke-[2.8]" />
        </button>

        {/* Top Oak Header */}
        <div className="relative px-4 pt-3.5 pb-3 border-b-2 border-[#240F04] bg-gradient-to-b from-[#5A2D15] to-[#3B1B0A] flex items-center gap-3 pr-11">
          <div className="w-16 h-16 rounded-[11px] border-2 border-[#240F04] bg-gradient-to-b from-[#8CA771] via-[#6F8957] to-[#495B38] p-1 flex items-center justify-center shrink-0 shadow-[inset_0_2px_6px_rgba(0,0,0,0.45)]">
            <SanctuaryBuildingVisual buildingId={building.buildingId} level={building.level} className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-serif font-bold text-[#FDE68A]/85 truncate">
              Nivel {building.level}/{def.maxLevel} · {plot?.label || 'Solar'}
            </div>
            <h3 className="font-serif font-black text-[16px] text-[#FEF3C7] leading-tight truncate">
              {def.name}
            </h3>
            <div className="mt-1 flex items-center gap-3 text-[11px] font-mono font-bold text-[#E8CE9F] tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Users className="w-3 h-3 text-[#93C5FD]" />
                +{curPop}
              </span>
              <span className="inline-flex items-center gap-1">
                <Shield className="w-3 h-3 text-[#FCD34D]" />
                +{curValor} Valor
              </span>
            </div>
          </div>
        </div>

        {/* Parchment Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-3.5 space-y-3 mat-parchment bg-[#F2DEC0]">
          {/* Primary Game Mode Portal Button (for core buildings: Misiones, Taberna, Forja, Orden, Héroes, Tienda) */}
          {def.routeTab && def.routeLabel && (
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                onEnterPortal(def.routeTab!);
              }}
              className="w-full py-2.5 px-4 rounded-[10px] mat-crimson bg-[#B93829] hover:bg-[#CE4130] border-2 border-[#2A0B07] text-white font-serif font-black text-[13px] flex items-center justify-between shadow-[inset_0_2px_0_#FCA5A5,0_3px_0_#2A0B07] cursor-pointer active:translate-y-0.5 transition-transform"
            >
              <span className="whitespace-nowrap truncate">{def.routeLabel}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          )}

          {/* Description */}
          <p className="text-[12px] font-semibold text-[#3A1B09] leading-snug bg-[#E8CE9F]/80 px-3 py-2 rounded-[9px] border border-[#8E6232]/50">
            {def.description}
          </p>

          {/* Active Construction / Upgrade Progress Card */}
          {isUnderConstruction && (
            <div className="rounded-[10px] border-2 border-[#78350F] bg-[#3B1B0A] p-3 text-[#FEF3C7] space-y-2">
              <div className="flex items-center justify-between text-[12px] font-serif font-black">
                <span className="inline-flex items-center gap-1.5 text-[#FDE68A]">
                  <Hammer className="w-3.5 h-3.5 animate-bounce" />
                  {building.targetLevel && building.targetLevel > building.level
                    ? `Mejorando a Nv. ${building.targetLevel}`
                    : 'Construyendo edificio'}
                </span>
                <span className="font-mono tabular-nums text-[#FCD34D]">
                  {formatCountdownSeconds(remainingSec)}
                </span>
              </div>

              <button
                type="button"
                disabled={!canSpeedUp}
                onClick={() => onSpeedUp(building.instanceId)}
                className={`w-full py-2 px-3 rounded-[8px] border-2 text-[12px] font-serif font-black flex items-center justify-center gap-2 transition-transform whitespace-nowrap ${
                  canSpeedUp
                    ? 'mat-emerald bg-[#1D8A5A] hover:bg-[#23A36B] border-[#103824] text-white shadow-[inset_0_2px_0_#6EE7B7,0_2px_0_#0A2416] cursor-pointer active:translate-y-0.5'
                    : 'bg-[#291308] border-[#1A0B04] text-[#9A7B56] opacity-75 cursor-not-allowed'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                {speedUpCost === 0 ? (
                  <span>Finalizar Gratis</span>
                ) : (
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    Acelerar ({speedUpCost}
                    <img src="/assets/items/gema_del_recuerdo.webp" alt="Cristales del Recuerdo" className="w-3.5 h-3.5 object-contain" />)
                  </span>
                )}
              </button>
            </div>
          )}

          {/* Resource Production & Collection */}
          {def.production && resourceMeta && (
            <div className="rounded-[10px] border-2 border-[#8E6232] bg-[#E8CE9F] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <img src={resourceMeta.icon} alt="" className="w-6 h-6 object-contain shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[12px] font-serif font-black text-[#281004] truncate">
                      {def.production.label}
                    </div>
                    <div className="text-[11px] font-mono font-bold text-[#6E3E1B] tabular-nums">
                      +{curRate} {resourceMeta.short}/min · Tope {yieldInfo.cap}
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono font-black text-[13px] text-[#281004] tabular-nums shrink-0">
                  {yieldInfo.amount} / {yieldInfo.cap}
                </div>
              </div>

              {/* Storage Bar */}
              <div className="w-full h-2.5 rounded-full bg-[#36190A] border border-[#240F04] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#F59E0B] to-[#FDE047] transition-[width] duration-300"
                  style={{ width: `${yieldInfo.progressPct}%` }}
                />
              </div>

              <button
                type="button"
                disabled={!yieldInfo.isReady}
                onClick={() => onCollect(building.instanceId)}
                className={`w-full py-2 px-3 rounded-[8px] border-2 text-[12px] font-serif font-black transition-transform whitespace-nowrap ${
                  yieldInfo.isReady
                    ? 'mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#241005] cursor-pointer active:translate-y-0.5'
                    : 'bg-[#D7B98A] border-[#8E6232]/60 text-[#6E3E1B]/75 cursor-not-allowed'
                }`}
              >
                {yieldInfo.isReady
                  ? `Recoger +${yieldInfo.amount} ${resourceMeta.short}`
                  : 'Acumulando recursos...'}
              </button>
            </div>
          )}

          {/* Farm Animal Species Manager */}
          {building.buildingId === 'granja' && (
            <div className="rounded-[10px] border-2 border-[#8E6232] bg-[#E8CE9F] p-3 space-y-2">
              <div className="flex items-center justify-between text-[12px] font-serif font-black text-[#281004]">
                <span>Corral de Animales</span>
                <span className="text-[10.5px] font-mono text-[#6E3E1B]">
                  {(building.farmUnlockedSpecies?.length ?? 1)}/{FARM_SPECIES_ORDER.length} especies
                </span>
              </div>
              <div className="space-y-1.5">
                {FARM_SPECIES_ORDER.map((spId) => {
                  const sp = FARM_SPECIES[spId];
                  const unlockedList = building.farmUnlockedSpecies ?? ['gallinas'];
                  const isUnlocked = unlockedList.includes(spId);
                  const isActive = (building.farmActiveSpecies ?? 'gallinas') === spId;
                  const levelOk = building.level >= sp.unlockFarmLevel;
                  const canUnlock =
                    !isUnlocked &&
                    levelOk &&
                    gold >= sp.unlockGoldCost &&
                    materials.wood >= sp.unlockWoodCost;

                  return (
                    <div
                      key={spId}
                      className={`rounded-[8px] border px-2.5 py-1.5 flex items-center justify-between gap-2 ${
                        isActive
                          ? 'border-[#15803D] bg-[#DCFCE7]'
                          : 'border-[#C69E67] bg-[#F6E8D1]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-base leading-none shrink-0">{sp.emoji}</span>
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-serif font-black text-[#281004] truncate">
                            {sp.name}
                          </div>
                          <div className="text-[10px] font-mono font-bold text-[#6E3E1B] truncate">
                            {sp.produceLabel} · +{sp.goldBonusPerCollect} Oro
                          </div>
                        </div>
                      </div>

                      {isActive ? (
                        <span className="px-2 py-0.5 rounded bg-[#15803D] text-white text-[10px] font-serif font-black shrink-0">
                          Activo
                        </span>
                      ) : isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playSFX('click');
                            onSelectFarmSpecies(building.instanceId, spId);
                          }}
                          className="px-2.5 py-1 rounded-[7px] bg-[#E5A93B] hover:bg-[#F3B94C] border border-[#2A1407] text-[#240F04] text-[10.5px] font-serif font-black cursor-pointer shrink-0"
                        >
                          Elegir
                        </button>
                      ) : !levelOk ? (
                        <span className="text-[10px] font-mono font-bold text-[#991B1B] shrink-0">
                          Granja Nv.{sp.unlockFarmLevel}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canUnlock}
                          onClick={() => onUnlockFarmSpecies(building.instanceId, spId)}
                          className={`px-2 py-1 rounded-[7px] border text-[10px] font-mono font-black inline-flex items-center gap-1 shrink-0 ${
                            canUnlock
                              ? 'bg-[#1D8A5A] hover:bg-[#23A36B] border-[#103824] text-white cursor-pointer'
                              : 'bg-[#C9AC82] border-[#78522A] text-[#5C3A1B] opacity-75 cursor-not-allowed'
                          }`}
                        >
                          <span>+{sp.unlockGoldCost}</span>
                          <img src="/assets/items/moneda_de_moonhaven.webp" alt="" className="w-3 h-3" />
                          <span>{sp.unlockWoodCost}</span>
                          <img src="/assets/items/madera_santuario_icon.webp" alt="" className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Upgrade Section */}
          {!isUnderConstruction && (
            <div className="rounded-[10px] border-2 border-[#8E6232] bg-[#E8CE9F] p-3 space-y-2.5">
              {isMaxLevel ? (
                <div className="text-center py-1 text-[12px] font-serif font-black text-[#6E3E1B] flex items-center justify-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#B45309]" />
                  <span>Nivel Máximo Alcanzado</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-[12px] font-serif font-black text-[#281004]">
                    <span className="inline-flex items-center gap-1.5">
                      <ArrowUpCircle className="w-4 h-4 text-[#9A3412]" />
                      Mejorar a Nivel {building.level + 1}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#6E3E1B] tabular-nums">
                      <Clock className="w-3 h-3" />
                      {formatCountdownSeconds(upgradeDuration)}
                    </span>
                  </div>

                  {/* Next level stat deltas */}
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono font-bold text-[#3A1B09] tabular-nums">
                    <div className="bg-[#F6E8D1] border border-[#C69E67] rounded-[7px] px-2.5 py-1 flex items-center justify-between">
                      <span>Población</span>
                      <span className="text-[#15803D]">
                        +{curPop} → +{nextPop}
                      </span>
                    </div>
                    <div className="bg-[#F6E8D1] border border-[#C69E67] rounded-[7px] px-2.5 py-1 flex items-center justify-between">
                      <span>Valor</span>
                      <span className="text-[#15803D]">
                        +{curValor} → +{nextValor}
                      </span>
                    </div>
                    {def.production && (
                      <div className="col-span-2 bg-[#F6E8D1] border border-[#C69E67] rounded-[7px] px-2.5 py-1 flex items-center justify-between">
                        <span>Producción ({resourceMeta?.short}/min)</span>
                        <span className="text-[#15803D]">
                          {curRate} → {nextRate}
                        </span>
                      </div>
                    )}
                  </div>

                  {!hallOk && (
                    <div className="text-[11px] font-bold text-[#991B1B] bg-[#FEE2E2] border border-[#FCA5A5] rounded-[7px] px-2.5 py-1.5 text-center">
                      Requiere Hoguera Nivel {nextHallReq}
                    </div>
                  )}

                  {/* Required Materials Breakdown */}
                  <div className="flex items-center justify-center gap-3 text-[11px] font-mono font-bold tabular-nums bg-[#F6E8D1] border border-[#C69E67] rounded-[7px] px-2.5 py-1">
                    <span className={`inline-flex items-center gap-1 ${goldOk ? 'text-[#281004]' : 'text-[#991B1B]'}`}>
                      <img src="/assets/items/moneda_de_moonhaven.webp" alt="" className="w-3.5 h-3.5" />
                      {upgradeCosts.gold.toLocaleString()}
                    </span>
                    <span className={`inline-flex items-center gap-1 ${woodOk ? 'text-[#281004]' : 'text-[#991B1B]'}`}>
                      <img src="/assets/items/madera_santuario_icon.webp" alt="" className="w-3.5 h-3.5" />
                      {upgradeCosts.wood}
                    </span>
                    <span className={`inline-flex items-center gap-1 ${stoneOk ? 'text-[#281004]' : 'text-[#991B1B]'}`}>
                      <img src="/assets/items/LINGOTE ACERO.webp" alt="" className="w-3.5 h-3.5" />
                      {upgradeCosts.stone}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={!hallOk || !resourcesOk}
                    onClick={() => onUpgrade(building.instanceId)}
                    className={`w-full py-2.5 px-4 rounded-[9px] border-2 text-[12.5px] font-serif font-black flex items-center justify-center gap-2 transition-transform whitespace-nowrap ${
                      hallOk && resourcesOk
                        ? 'mat-emerald bg-[#1D8A5A] hover:bg-[#23A36B] border-[#103824] text-white shadow-[inset_0_2px_0_#6EE7B7,0_3px_0_#0A2416] cursor-pointer active:translate-y-0.5'
                        : 'bg-[#C9AC82] border-[#78522A] text-[#5C3A1B] opacity-80 cursor-not-allowed'
                    }`}
                  >
                    <span>Mejorar a Nv. {building.level + 1}</span>
                  </button>
                </>
              )}
            </div>
          )}

          {/* Secondary Utility Row: Move / Demolish */}
          {(canMove || canDemolish) && (
            <div className="flex items-center gap-2 pt-0.5">
              {canMove && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    onStartMove(building.instanceId);
                  }}
                  className="flex-1 py-2 px-3 rounded-[8px] mat-wood-oak bg-[#4A2511] hover:bg-[#5E3219] border-2 border-[#240F04] text-[#FDE68A] font-serif font-black text-[11.5px] flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-0.5 transition-transform whitespace-nowrap"
                >
                  <Move className="w-3.5 h-3.5" />
                  <span>Mover Solar</span>
                </button>
              )}

              {canDemolish && !confirmDemolish && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setConfirmDemolish(true);
                  }}
                  className="py-2 px-3 rounded-[8px] bg-[#7F1D1D] hover:bg-[#991B1B] border-2 border-[#450A0A] text-[#FEE2E2] font-serif font-black text-[11.5px] flex items-center justify-center gap-1 cursor-pointer active:translate-y-0.5 transition-transform whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Demoler</span>
                </button>
              )}

              {canDemolish && confirmDemolish && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('thud');
                    onDemolish(building.instanceId);
                  }}
                  className="py-2 px-3 rounded-[8px] bg-[#DC2626] hover:bg-[#EF4444] border-2 border-[#450A0A] text-white font-serif font-black text-[11.5px] flex items-center justify-center gap-1 cursor-pointer active:translate-y-0.5 transition-transform whitespace-nowrap"
                >
                  <span>¿Confirmar?</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface BuildPlotModalProps {
  plotId: string;
  buildings: PlacedBuildingState[];
  hallLevel: number;
  gold: number;
  materials: SanctuaryMaterials;
  onClose: () => void;
  onConstruct: (plotId: string, buildingId: SanctuaryBuildingId) => void;
}

export const BuildPlotModal: React.FC<BuildPlotModalProps> = ({
  plotId,
  buildings,
  hallLevel,
  gold,
  materials,
  onClose,
  onConstruct,
}) => {
  const [filter, setFilter] = useState<'all' | SanctuaryBuildingCategory>('all');
  const plot = ALL_SANCTUARY_PLOTS.find((p) => p.id === plotId);
  const plotZone = plot?.zone ?? 'surface';
  const catalogZone =
    plotZone === 'cryovain' || plotZone === 'nordic' || plotZone === 'coast' ? 'surface' : plotZone;

  const countByType = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of buildings) {
      map[b.buildingId] = (map[b.buildingId] || 0) + 1;
    }
    return map;
  }, [buildings]);

  const catalogItems = useMemo(() => {
    return BUILDABLE_CATALOG_ORDER.map((id) => SANCTUARY_BUILDINGS[id]).filter((def) => {
      const allowedZones = def.allowedZones ?? ['surface'];
      if (!allowedZones.includes(catalogZone)) return false;
      if (filter === 'all') return true;
      return def.category === filter;
    });
  }, [filter, catalogZone]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Construir en el Santuario"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.playSFX('click');
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[376px] max-h-[86vh] rounded-[16px] border-[3px] border-[#240F04] mat-wood-oak bg-[#4A2511] shadow-[inset_0_2px_0_#7C4623,0_14px_30px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden"
      >
        <WoodCornerRivets />

        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            onClose();
          }}
          aria-label="Cerrar"
          className="absolute top-2.5 right-2.5 z-30 w-8 h-8 rounded-full border-2 border-[#2A0B07] mat-crimson bg-[#B93829] hover:bg-[#CE4130] text-[#FEF3C7] flex items-center justify-center shadow-[inset_0_1px_0_#FCA5A5,0_2px_4px_rgba(0,0,0,0.65)] cursor-pointer hover:scale-105 active:scale-90 transition-transform"
        >
          <X className="w-4 h-4 stroke-[2.8]" />
        </button>

        {/* Header */}
        <div className="px-4 pt-3.5 pb-2.5 border-b-2 border-[#240F04] bg-gradient-to-b from-[#5A2D15] to-[#3B1B0A] pr-11">
          <div className="flex items-center justify-between gap-2 text-[11px] font-serif font-bold text-[#FDE68A]/85">
            <span className="truncate">{plot?.label || 'Solar disponible'} · Hoguera Nv. {hallLevel}</span>
            <span className="inline-flex items-center gap-2 font-mono text-[10.5px] text-[#FEF3C7] shrink-0">
              <span className="inline-flex items-center gap-0.5">
                <img src="/assets/items/madera_santuario_icon.webp" alt="Madera" className="w-3.5 h-3.5" />
                {materials.wood}
              </span>
              <span className="inline-flex items-center gap-0.5">
                <img src="/assets/items/LINGOTE ACERO.webp" alt="Mineral" className="w-3.5 h-3.5" />
                {materials.stone}
              </span>
            </span>
          </div>
          <h3 className="font-serif font-black text-[17px] text-[#FEF3C7] leading-tight flex items-center gap-2">
            <Hammer className="w-4 h-4 text-[#FBBF24]" />
            <span>Construir Edificio</span>
          </h3>

          {/* Category Tabs */}
          <div className="mt-2.5 flex items-center gap-1 p-1 rounded-[9px] bg-[#240F04]/90 border border-[#6E3E1B]">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'economia', label: 'Economía' },
                { id: 'militar', label: 'Militar' },
                { id: 'decoracion', label: 'Adornos' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setFilter(tab.id);
                }}
                className={`flex-1 py-1.5 px-2 rounded-[7px] text-[11px] font-serif font-black transition-colors cursor-pointer whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-[#E5A93B] text-[#240F04] shadow-sm'
                    : 'text-[#E8CE9F] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Build List */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2.5 mat-parchment bg-[#F2DEC0]">
          {catalogItems.map((def) => {
            const builtCount = countByType[def.id] || 0;
            const atLimit = builtCount >= def.maxCount;
            const reqHall = def.requiredHallByLevel[0] ?? 1;
            const costs = getBuildingLevelCosts(def.id, 0);
            const buildSecs = def.buildSecondsByLevel[0] ?? 4;
            const goldOk = gold >= costs.gold;
            const woodOk = materials.wood >= costs.wood;
            const stoneOk = materials.stone >= costs.stone;
            const canAfford = goldOk && woodOk && stoneOk;
            const unlocked = hallLevel >= reqHall;
            const canBuild = !atLimit && canAfford && unlocked;

            const popGain = def.populationByLevel[0] ?? 0;
            const valorGain = def.valorByLevel[0] ?? 0;
            const resMeta = def.production ? SANCTUARY_RESOURCE_META[def.production.resource] : null;
            const rateGain = def.production?.perMinuteByLevel[0] ?? 0;

            return (
              <div
                key={def.id}
                className="rounded-[11px] border-2 border-[#8E6232] bg-[#E8CE9F] p-2.5 flex items-center gap-3 shadow-[0_2px_0_rgba(58,27,9,0.2)]"
              >
                <div className="w-15 h-15 rounded-[9px] border-2 border-[#2A1407] bg-gradient-to-b from-[#8CA771] to-[#52693E] p-1 flex items-center justify-center shrink-0">
                  <SanctuaryBuildingVisual buildingId={def.id} level={1} className="w-full h-full object-contain" />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-serif font-black text-[13px] text-[#281004] truncate">
                      {def.name}
                    </h4>
                    <span className="text-[10.5px] font-mono font-bold text-[#6E3E1B] tabular-nums shrink-0">
                      {builtCount}/{def.maxCount}
                    </span>
                  </div>

                  <div className="text-[11px] font-mono font-bold text-[#5A3114] tabular-nums flex flex-wrap items-center gap-x-2">
                    <span>+{popGain} Pob.</span>
                    <span>·</span>
                    <span>+{valorGain} Valor</span>
                    {resMeta && (
                      <>
                        <span>·</span>
                        <span>
                          +{rateGain} {resMeta.short}/m
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[10.5px] font-mono font-bold text-[#6E3E1B] inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3 h-3" />
                      {formatCountdownSeconds(buildSecs)}
                    </span>

                    {atLimit ? (
                      <span className="text-[11px] font-serif font-black text-[#6E3E1B]">
                        Ya construido
                      </span>
                    ) : !unlocked ? (
                      <span className="text-[11px] font-serif font-black text-[#991B1B]">
                        Hoguera Nv. {reqHall}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canBuild}
                        onClick={() => onConstruct(plotId, def.id)}
                        className={`py-1 px-2.5 rounded-[8px] border-2 text-[10.5px] font-serif font-black inline-flex items-center gap-1.5 transition-transform whitespace-nowrap ${
                          canBuild
                            ? 'mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-[#2A1407] text-[#240F04] shadow-[inset_0_1px_0_#FDE68A,0_2px_0_#241005] cursor-pointer active:translate-y-0.5'
                            : 'bg-[#C9AC82] border-[#78522A] text-[#5C3A1B] opacity-75 cursor-not-allowed'
                        }`}
                      >
                        <span className={`inline-flex items-center gap-0.5 font-mono tabular-nums ${goldOk ? '' : 'text-[#991B1B]'}`}>
                          {costs.gold}
                          <img src="/assets/items/moneda_de_moonhaven.webp" alt="" className="w-3 h-3 object-contain" />
                        </span>
                        {costs.wood > 0 && (
                          <span className={`inline-flex items-center gap-0.5 font-mono tabular-nums ${woodOk ? '' : 'text-[#991B1B]'}`}>
                            {costs.wood}
                            <img src="/assets/items/madera_santuario_icon.webp" alt="" className="w-3 h-3 object-contain" />
                          </span>
                        )}
                        {costs.stone > 0 && (
                          <span className={`inline-flex items-center gap-0.5 font-mono tabular-nums ${stoneOk ? '' : 'text-[#991B1B]'}`}>
                            {costs.stone}
                            <img src="/assets/items/LINGOTE ACERO.webp" alt="" className="w-3 h-3 object-contain" />
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
