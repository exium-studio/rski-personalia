import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Center,
  Checkbox,
  FormControl,
  FormLabel,
  HStack,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  SimpleGrid,
  Text,
  useDisclosure,
  useToast,
  VStack,
  Wrap,
} from "@chakra-ui/react";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useState } from "react";
import useBackOnClose from "../../hooks/useBackOnClose";
import useDataState from "../../hooks/useDataState";
import backOnClose from "../../lib/backOnClose";
import formatDate from "../../lib/formatDate";
import req from "../../lib/req";
import ComponentSpinner from "../independent/ComponentSpinner";
import NoData from "../independent/NoData";
import CContainer from "../wrapper/CContainer";
import DisclosureHeader from "./DisclosureHeader";
import SearchComponent from "./input/SearchComponent";
import Textarea from "./input/Textarea";
import Retry from "./Retry";

const PESAN_KENDALA =
  "Terjadi kendala, silahkan periksa jaringan atau hubungi SIM RS";

function pesanError(e: any): string {
  const pesan = e?.response?.data?.message;
  return typeof pesan === "string" ? pesan : PESAN_KENDALA;
}

/** Jam dari "YYYY-MM-DD HH:mm:ss" atau "HH:mm:ss" tanpa konversi zona waktu. */
function jam(waktu?: string | null): string {
  return waktu?.match(/(\d{2}:\d{2})(:\d{2})?/)?.[1] || "-";
}

const QrPresensi = ({ diklat, isDisabled }: any) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  useBackOnClose(`qr-presensi-diklat-${diklat.id}`, isOpen, onOpen, onClose);

  const [kode, setKode] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!isOpen) return;

    let aktif = true;
    let timer: ReturnType<typeof setTimeout>;

    const ambilKode = () => {
      req
        .get(`/api/rski/dashboard/perusahaan/diklat/${diklat.id}/presensi/qr`)
        .then((r) => {
          if (!aktif) return;
          setKode(r.data.data.kode);
          setError(undefined);
          timer = setTimeout(
            ambilKode,
            Math.max(1, r.data.data.sisa_detik) * 1000,
          );
        })
        .catch((e) => {
          if (!aktif) return;
          // Kode lama segera kedaluwarsa, jadi jangan biarkan tetap tampil
          setKode(undefined);
          setError(pesanError(e));
          timer = setTimeout(ambilKode, 5000);
        });
    };
    ambilKode();

    return () => {
      aktif = false;
      clearTimeout(timer);
    };
  }, [isOpen, diklat.id]);

  return (
    <>
      <Button
        className="btn-ap clicky"
        colorScheme="ap"
        onClick={onOpen}
        isDisabled={isDisabled}
        flexShrink={0}
      >
        Tampilkan QR
      </Button>

      <Modal isOpen={isOpen} onClose={backOnClose} size={"full"}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>
            <DisclosureHeader title={"QR Presensi Diklat"} />
          </ModalHeader>
          <ModalBody>
            <VStack gap={6} textAlign={"center"}>
              <Text fontSize={24} fontWeight={600}>
                {diklat.nama_diklat}
              </Text>

              {/* Latar putih agar tetap terbaca kamera pada mode gelap */}
              <Center bg={"white"} p={6} borderRadius={12} minH={"300px"}>
                {kode && (
                  <QRCodeSVG
                    value={kode}
                    level="M"
                    style={{ width: "min(70vw, 60vh)", height: "auto" }}
                  />
                )}
                {!kode && !error && <ComponentSpinner />}
                {!kode && error && (
                  <Text color={"red.500"} maxW={"400px"}>
                    {error}
                  </Text>
                )}
              </Center>

              <Text opacity={0.6}>
                Pindai dari aplikasi karyawan, menu Diklat. Kode berganti
                otomatis, foto kode lama tidak berlaku.
              </Text>
            </VStack>
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
};

interface Props {
  diklat: any;
  editPermission?: boolean;
}

export default function PresensiDiklatModal({ diklat, editPermission }: Props) {
  const { isOpen, onOpen, onClose } = useDisclosure();
  useBackOnClose(`presensi-diklat-${diklat.id}`, isOpen, onOpen, onClose);

  const { error, loading, data, retry } = useDataState<any[]>({
    initialData: undefined,
    url: `/api/rski/dashboard/perusahaan/diklat/${diklat.id}/presensi`,
    conditions: isOpen,
    dependencies: [isOpen],
  });

  const toast = useToast();
  const [search, setSearch] = useState("");
  const [tanggal, setTanggal] = useState<string>("");
  const [dipilih, setDipilih] = useState<number[]>([]);
  const [catatan, setCatatan] = useState("");
  const [menyimpan, setMenyimpan] = useState<boolean | null>(null);

  const daftarHari: string[] =
    data?.[0]?.presensi?.map((p: any) => p.tanggal) || [];
  const hariAktif = daftarHari.includes(tanggal) ? tanggal : daftarHari[0];
  const peserta = data?.filter((p: any) =>
    `${p.nama} ${p.nik} ${p.unit_kerja}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const presensiHari = useCallback(
    (p: any) => p.presensi?.find((x: any) => x.tanggal === hariAktif),
    [hariAktif],
  );
  const jumlahHadir = data?.filter((p: any) => presensiHari(p)?.hadir).length;

  function koreksi(hadir: boolean) {
    setMenyimpan(hadir);
    req
      .post(
        `/api/rski/dashboard/perusahaan/diklat/${diklat.id}/presensi`,
        {
          user_id: dipilih,
          tanggal: hariAktif.split("-").reverse().join("-"),
          hadir,
          catatan,
        },
      )
      .then((r) => {
        toast({
          status: "success",
          title: r.data.message,
          position: "bottom-right",
          isClosable: true,
        });
        setDipilih([]);
        setCatatan("");
        retry();
      })
      .catch((e) => {
        toast({
          status: "error",
          title: pesanError(e),
          position: "bottom-right",
          isClosable: true,
        });
      })
      .finally(() => setMenyimpan(null));
  }

  const koreksiDisabled =
    !editPermission || dipilih.length === 0 || !catatan.trim();

  return (
    <>
      <Button
        colorScheme="ap"
        variant={"ghost"}
        className="clicky"
        onClick={onOpen}
      >
        Lihat
      </Button>

      <Modal
        isOpen={isOpen}
        onClose={backOnClose}
        size={"3xl"}
        scrollBehavior="inside"
        isCentered
        blockScrollOnMount={false}
      >
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>
            <DisclosureHeader title={"Presensi Diklat"} />
          </ModalHeader>

          <ModalBody className="scrollY">
            {loading && <ComponentSpinner minH={"300px"} />}

            {!loading && error && (
              <Center minH={"300px"}>
                <Retry loading={loading} retry={retry} />
              </Center>
            )}

            {!loading && !error && data?.length === 0 && (
              <NoData minH={"300px"} />
            )}

            {!loading && !error && data && data.length > 0 && (
              <CContainer gap={4}>
                <Alert status="info" alignItems={"start"}>
                  <AlertIcon />
                  <AlertDescription>
                    Setelah presensi dipakai, sertifikat dan jam diklat hanya
                    diberikan kepada peserta yang hadir di semua hari
                    pelaksanaan.
                  </AlertDescription>
                </Alert>

                <HStack>
                  <Select
                    aria-label="Tanggal presensi"
                    value={hariAktif}
                    onChange={(e) => {
                      setTanggal(e.target.value);
                      setDipilih([]);
                    }}
                  >
                    {daftarHari.map((h) => (
                      <option key={h} value={h}>
                        {formatDate(`${h}T00:00:00`, "long")}
                      </option>
                    ))}
                  </Select>

                  <QrPresensi diklat={diklat} isDisabled={!editPermission} />
                </HStack>

                <SearchComponent
                  name="search_presensi_diklat"
                  onChangeSetter={setSearch}
                  inputValue={search}
                />

                <Text fontWeight={500}>
                  Hadir {jumlahHadir} dari {data.length} peserta
                </Text>

                <CContainer gap={2}>
                  {peserta?.map((p: any) => {
                    const presensi = presensiHari(p);
                    return (
                      <HStack
                        key={p.user_id}
                        p={4}
                        bg={"var(--divider)"}
                        borderRadius={8}
                        align={"start"}
                      >
                        <Checkbox
                          aria-label={`Pilih ${p.nama}`}
                          colorScheme="ap"
                          mt={1}
                          isDisabled={!editPermission}
                          isChecked={dipilih.includes(p.user_id)}
                          onChange={(e) =>
                            setDipilih((ps) =>
                              e.target.checked
                                ? [...ps, p.user_id]
                                : ps.filter((id) => id !== p.user_id),
                            )
                          }
                        />

                        <Box flex={1}>
                          <Text fontWeight={500}>{p.nama}</Text>
                          <Text fontSize={14} opacity={0.6}>
                            {[p.nik, p.unit_kerja].filter(Boolean).join(" · ")}
                          </Text>
                          <Text fontSize={14} opacity={0.6}>
                            Masuk {jam(presensi?.jam_masuk)}, pulang{" "}
                            {jam(presensi?.jam_keluar)}
                          </Text>
                          {presensi?.catatan && (
                            <Text fontSize={14} opacity={0.6}>
                              Koreksi: {presensi.catatan}
                            </Text>
                          )}
                        </Box>

                        <Wrap justify={"end"} maxW={"200px"}>
                          <Badge
                            borderRadius={"full"}
                            colorScheme={presensi?.hadir ? "green" : "red"}
                          >
                            {presensi?.hadir ? "Hadir" : "Belum hadir"}
                          </Badge>
                          {presensi?.metode === "manual" && (
                            <Badge borderRadius={"full"}>Manual</Badge>
                          )}
                        </Wrap>
                      </HStack>
                    );
                  })}
                </CContainer>
              </CContainer>
            )}
          </ModalBody>

          <ModalFooter>
            <CContainer gap={3}>
              <FormControl>
                <FormLabel>
                  Alasan koreksi ({dipilih.length} peserta dipilih)
                </FormLabel>
                <Textarea
                  name="catatan"
                  placeholder="Contoh: HP peserta rusak, hadir sesuai daftar tanda tangan"
                  onChangeSetter={(input: any) => setCatatan(input || "")}
                  inputValue={catatan}
                />
              </FormControl>

              <SimpleGrid columns={2} gap={2}>
                <Button
                  className="btn-solid clicky"
                  isDisabled={koreksiDisabled || menyimpan === true}
                  isLoading={menyimpan === false}
                  onClick={() => koreksi(false)}
                >
                  Tandai Tidak Hadir
                </Button>
                <Button
                  className="btn-ap clicky"
                  colorScheme="ap"
                  isDisabled={koreksiDisabled || menyimpan === false}
                  isLoading={menyimpan === true}
                  onClick={() => koreksi(true)}
                >
                  Tandai Hadir
                </Button>
              </SimpleGrid>
            </CContainer>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
}
