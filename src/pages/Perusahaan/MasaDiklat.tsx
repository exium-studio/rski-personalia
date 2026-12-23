import { HStack } from "@chakra-ui/react";
import { useState } from "react";
import ExportMasaDiklatModal from "../../components/dependent/ExportMasaDiklatModal";
import FilterMasaDiklat from "../../components/dependent/FilterMasaDiklat";
import MultiSelectUnitKerja from "../../components/dependent/_Select/MultiSelectUnitKerja";
import DateRangePickerModal from "../../components/dependent/input/DateRangePickerModal";
import SearchComponent from "../../components/dependent/input/SearchComponent";
import TabelMasaDiklat from "../../components/dependent/TabelMasaDiklat";
import CContainer from "../../components/wrapper/CContainer";
import CWrapper from "../../components/wrapper/CWrapper";
import PermissionTooltip from "../../components/wrapper/PermissionTooltip";
import { useLightDarkColor } from "../../constant/colors";
import { responsiveSpacing } from "../../constant/sizes";
import useAuth from "../../global/useAuth";
import isHasPermissions from "../../lib/isHasPermissions";

export default function MasaDiklat() {
  // SX
  const lightDarkColor = useLightDarkColor();

  // Filter Config
  const tahunIni = new Date().getFullYear();
  const defaultFilterConfig = {
    search: "",
    unit_kerja: undefined as any,
    tgl_mulai: new Date(tahunIni, 0, 1),
    tgl_selesai: new Date(tahunIni, 11, 31),
    less_than: undefined as any,
    more_than: undefined as any,
  };
  const [filterConfig, setFilterConfig] = useState<any>(defaultFilterConfig);

  const { userPermissions } = useAuth();
  const exportPermissions = isHasPermissions(userPermissions, [9]);

  return (
    <>
      <CWrapper>
        <CContainer
          flex={1}
          px={responsiveSpacing}
          pb={responsiveSpacing}
          pt={0}
          bg={lightDarkColor}
          borderRadius={12}
          overflowY={"auto"}
          className="scrollY"
        >
          <HStack
            py={responsiveSpacing}
            justify={"space-between"}
            w={"100%"}
            className="tabelConfig scrollX"
            overflowX={"auto"}
            flexShrink={0}
          >
            <SearchComponent
              minW={"165px"}
              name="search"
              onChangeSetter={(input) => {
                setFilterConfig({ ...filterConfig, search: input });
              }}
              inputValue={filterConfig.search}
            />

            <FilterMasaDiklat
              id={"filter-masa-diklat-index"}
              inputValue={filterConfig}
              onConfirm={setFilterConfig}
            />

            <DateRangePickerModal
              id="masa-diklat-date-range"
              name="date-range"
              minW={"165px"}
              w={"fit-content"}
              onConfirm={(input) => {
                setFilterConfig((ps: any) => ({
                  ...ps,
                  tgl_mulai: input?.from,
                  tgl_selesai: input?.to,
                }));
              }}
              inputValue={{
                from: filterConfig.tgl_mulai,
                to: filterConfig.tgl_selesai,
              }}
              maxRange={1830}
              nonNullable
              presetsConfig={["thisWeek", "thisMonth"]}
            />

            <MultiSelectUnitKerja
              name="unit_kerja"
              minW={"200px"}
              w={"fit-content"}
              onConfirm={(input) => {
                setFilterConfig((ps: any) => ({ ...ps, unit_kerja: input }));
              }}
              inputValue={filterConfig.unit_kerja}
              placeholder="Semua Unit Kerja"
              withSearch
            />

            <PermissionTooltip
              permission={exportPermissions}
              boxProps={{ w: "fit-content" }}
            >
              <ExportMasaDiklatModal
                filterConfig={filterConfig}
                isDisabled={!exportPermissions}
              />
            </PermissionTooltip>
          </HStack>

          <TabelMasaDiklat filterConfig={filterConfig} />
        </CContainer>
      </CWrapper>
    </>
  );
}
