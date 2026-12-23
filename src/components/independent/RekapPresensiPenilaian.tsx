import { SimpleGrid, SimpleGridProps, Text } from "@chakra-ui/react";
import formatDate from "../../lib/formatDate";
import CContainer from "../wrapper/CContainer";

interface Props extends SimpleGridProps {
  data: any;
}

/** Rekap presensi pada periode penilaian, dihitung backend. */
export default function RekapPresensiPenilaian({ data, ...props }: Props) {
  if (!data) return null;

  const daftar = [
    ["Hadir", data.hadir],
    ["Terlambat", data.terlambat],
    ["Alfa", data.alfa],
    ["Cuti (hari)", data.cuti_hari],
    ["Izin", data.izin],
  ];

  return (
    <CContainer gap={2}>
      <Text fontWeight={600}>Rekap Presensi</Text>
      <Text fontSize={14} opacity={0.6}>
        {formatDate(data.dari)} - {formatDate(data.sampai)}
      </Text>
      <SimpleGrid columns={[2, 3, 5]} gap={2} {...props}>
        {daftar.map(([label, nilai]) => (
          <CContainer
            key={label}
            p={3}
            bg={"var(--divider)"}
            borderRadius={8}
            align={"center"}
          >
            <Text fontSize={20} fontWeight={600}>
              {nilai ?? 0}
            </Text>
            <Text fontSize={12} opacity={0.6} textAlign={"center"}>
              {label}
            </Text>
          </CContainer>
        ))}
      </SimpleGrid>
    </CContainer>
  );
}
