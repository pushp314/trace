import { ACME_RECEPTION_MAP_DEF } from '@/content/maps/acmeReceptionMap';
import { APARTMENT_MAP_DEF } from '@/content/maps/apartmentMap';
import { ENGINEERING_DEPT_MAP_DEF } from '@/content/maps/engineeringDeptMap';
import { FORENSICS_LAB_MAP_DEF } from '@/content/maps/forensicsLabMap';
import { NOVABANK_MAP_DEF } from '@/content/maps/novaBankMap';
import { NOVAMART_MAP_DEF } from '@/content/maps/novaMartMap';
import { NOVA_CITY_MAP_DEF } from '@/content/maps/novaCityMap';
import {
    RESIDENCE_BENNETT_MAP_DEF,
    RESIDENCE_BROOKS_MAP_DEF,
    RESIDENCE_CHEN_MAP_DEF,
    RESIDENCE_HALE_SHOP_MAP_DEF,
    RESIDENCE_MERCER_MAP_DEF,
} from '@/content/maps/residenceMapBuilder';
import { SECURITY_DEPT_MAP_DEF } from '@/content/maps/securityDeptMap';
import { WorldManager } from '@/game/systems/WorldManager';
import type { MapId, WorldMapDefinition } from '@/types/game';

export const WORLD_MAPS: Record<MapId, WorldMapDefinition> = {
    apartment: APARTMENT_MAP_DEF,
    nova_city: NOVA_CITY_MAP_DEF,
    acme_reception: ACME_RECEPTION_MAP_DEF,
    engineering_dept: ENGINEERING_DEPT_MAP_DEF,
    security_dept: SECURITY_DEPT_MAP_DEF,
    forensics_lab: FORENSICS_LAB_MAP_DEF,
    residence_chen: RESIDENCE_CHEN_MAP_DEF,
    residence_brooks: RESIDENCE_BROOKS_MAP_DEF,
    residence_hale_shop: RESIDENCE_HALE_SHOP_MAP_DEF,
    residence_bennett: RESIDENCE_BENNETT_MAP_DEF,
    residence_mercer: RESIDENCE_MERCER_MAP_DEF,
    novabank: NOVABANK_MAP_DEF,
    novamart: NOVAMART_MAP_DEF,
};

export const WORLD_MAP_LIST: WorldMapDefinition[] = [
    APARTMENT_MAP_DEF,
    NOVA_CITY_MAP_DEF,
    ACME_RECEPTION_MAP_DEF,
    ENGINEERING_DEPT_MAP_DEF,
    SECURITY_DEPT_MAP_DEF,
    FORENSICS_LAB_MAP_DEF,
    RESIDENCE_CHEN_MAP_DEF,
    RESIDENCE_BROOKS_MAP_DEF,
    RESIDENCE_HALE_SHOP_MAP_DEF,
    RESIDENCE_BENNETT_MAP_DEF,
    RESIDENCE_MERCER_MAP_DEF,
    NOVABANK_MAP_DEF,
    NOVAMART_MAP_DEF,
];

export const worldManager = new WorldManager(WORLD_MAPS);
