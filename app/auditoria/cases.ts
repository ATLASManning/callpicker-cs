import { ANCONA_AUTOPARTES }      from './ancona-autopartes-data'
import { ARKANSAS }              from './arkansas-data'
import { FINSUS }                from './finsus-data'
import { GRUPOFRISA }            from './grupofrisa-data'
import { AGUA_INMACULADA }       from './agua-inmaculada-data'
import { SALUD_Y_HOGAR }         from './salud-y-hogar-data'
import { SAMALAB }               from './samalab-data'
import { LABSUS }                from './labsus-data'
import { ALIANZA }               from './alianza-data'
import { ALTERNET }              from './alternet-data'
import { AZYCO }                 from './azyco-data'
import { BRANDGROUP }            from './brandgroup-data'
import { CINTAS_COVE }           from './cintascove-data'
import { CLICKBALANCE }          from './clickbalance-data'
import { ELERY_BRANDS }          from './elerybrands-data'
import { HOSPITAL_SANTA_ROSA }   from './hospital-santa-rosa-data'
import { TRAVELLING }            from './travelling-data'
import { POLAK_GRUPO }           from './polak-grupo-data'
import { PUBSA }                 from './pubsa-data'
import { DENTAL_DISTRICT }       from './dental-district-data'
import { MEDICALL_EXPERT }       from './medicall-expert-data'
import { VAEO_BUSINESS_CLUB }    from './vaeo-business-club-data'
import { KOMBITEC }              from './kombitec-data'
import { NERUC_SEDE_CENTRAL }   from './neruc-sede-central-data'
import { JASON_DE_MEXICO }      from './jason-de-mexico-data'
import { GWEP }                  from './gwep-data'
import { MINT_CARGO }            from './mint-cargo-data'
import { CARGO_LIFT }            from './cargo-lift-data'
import { CASA_GALVAN }           from './casa-galvan-data'
import { GRUPO_2711 }            from './grupo-2711-data'
import { LI_FINANCIERA }         from './li-financiera-data'
import { SOFIA }                 from './sofia-data'
import { RDS_INVEST_VACAY }      from './rds-invest-vacay-data'
import { UNIVERSITY_4_PEOPLE }   from './university-4-people-data'
import { VIAJES_MACULL }        from './viajes-macull-data'
import { CP_190196 }           from './cp-190196-data'
import { TORRES_CORZO }         from './torres-corzo-data'
import { TECH_PEOPLE }          from './tech-people-data'
import { SYSTEM_OOAPAS }        from './system-ooapas-data'
import { SECCION_AMARILLA }     from './seccion-amarilla-data'
import { IMPAS_CHIHUAHUA }      from './impas-chihuahua-data'
import { ECODELI }              from './ecodeli-data'
import { ODONTOPREV }           from './odontoprev-data'
import { LINEACEL }             from './lineacel-data'
import { PROBEMEDIC }           from './probemedic-data'
import { ABRL }                 from './abrl-data'
import { CAMPESTRE_LOS_VIVEROS } from './campestre-los-viveros-data'
import { SAN_SON }              from './san-son-data'
import { SELLOMATIC }           from './sellomatic-data'
import { EASO }                 from './easo-data'
import { EHI_GLOBAL }           from './ehi-global-data'
import { CENTRO_ESTUDIOS_POSGRADO } from './centro-estudios-posgrado-data'
import { IML }                   from './iml-data'
import type { AuditoriaCase } from './types'

/* EL ORDEN DE ESTE ARREGLO IMPORTA PARA LAS CUENTAS SIN ASESOR.
   La barra de /auditoria ordena alfabéticamente los casos CON asesor y deja al
   final los que tienen `asesor: null` —las cuentas que murieron antes de entrar
   a cartera— respetando el orden en que aparecen AQUÍ. Mover una de esas la
   mueve en la pantalla; mover una de las demás no cambia nada. */
export const STATIC_CASES: AuditoriaCase[] = [
  ANCONA_AUTOPARTES, ARKANSAS, FINSUS, GRUPOFRISA, AGUA_INMACULADA, SALUD_Y_HOGAR,
  SAMALAB, LABSUS, ALIANZA, ALTERNET, AZYCO,
  BRANDGROUP, CINTAS_COVE, CLICKBALANCE, ELERY_BRANDS,
  HOSPITAL_SANTA_ROSA, TRAVELLING, POLAK_GRUPO, PUBSA,
  DENTAL_DISTRICT, MEDICALL_EXPERT, VAEO_BUSINESS_CLUB, KOMBITEC,
  NERUC_SEDE_CENTRAL, JASON_DE_MEXICO, GWEP, MINT_CARGO, CARGO_LIFT, CASA_GALVAN, GRUPO_2711, LI_FINANCIERA, SOFIA, RDS_INVEST_VACAY,
  UNIVERSITY_4_PEOPLE, VIAJES_MACULL, CP_190196, TORRES_CORZO, TECH_PEOPLE, SYSTEM_OOAPAS,
  SECCION_AMARILLA, IMPAS_CHIHUAHUA, ECODELI, ODONTOPREV, PROBEMEDIC, ABRL,
  CAMPESTRE_LOS_VIVEROS, SAN_SON, SELLOMATIC, EASO, EHI_GLOBAL,
  CENTRO_ESTUDIOS_POSGRADO, IML,
  LINEACEL,
]

export const STATIC_CASE_IDS: ReadonlySet<string> = new Set(STATIC_CASES.map(c => c.id))

export function getAuditCaseById(id: string): AuditoriaCase | null {
  return STATIC_CASES.find(c => c.id === id) ?? null
}
