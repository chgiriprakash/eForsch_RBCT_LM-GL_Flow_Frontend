import { Button } from "react-bootstrap";
import { useNavigate, useParams } from "react-router-dom";
import Modal from "../../../shared/components/Modal";
import { useEffect, useState, useCallback } from "react";
import updateProductFormConfig from "../../../shared/config/updateProductFormConfig";
import useAppDispatch from "../../../shared/hooks/useAppDispatch";
import { useAppSelector } from "../../../shared/hooks/customHooks";
import ReusableForm from "../../../shared/components/ReusableForm";
import {
  addFineChemicalOrder,
  getBudgetList,
  getFineChemicalById,
  editFineChemicals,
  shareProduct,
  getProfile,
  getCompanies,
  getStorageLocations,
  getHPhrases,
  getPPhrases,
  downloadPDFFineChecm,
  deleteFineChemicalBarcode,
} from "../dashboardSlice";
import addOrderFineChemicalFormConfig from "../../../shared/config/addOrderFineChemicalFormConfig";
import sharingRequestFormConfig from "../../../shared/config/sharingRequestFormConfig";
import AttachmentManager from "../../../shared/components/AttachmentManager";
const getPhraseList = (phrases: any): string[] => {
  if (Array.isArray(phrases)) {
    return phrases;
  }
  if (typeof phrases === "string") {
    const trimmed = phrases.trim();
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        return JSON.parse(trimmed);
      } catch (e) {}
    }
    return trimmed.split(",").map((item) => item.trim()).filter(Boolean);
  }
  return [];
};
const FineChemicalsDetails = () => {
  const userRole = JSON.parse(localStorage.getItem("user") || "{}");
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const { loading, error } = useAppSelector((state) => state.dashboard);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [profileMissing, setProfileMissing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  
  const [product, setProduct] = useState<any>(null);
  const [updateProd, setupdateProd] = useState<any>(null);
  const [order, setOrder] = useState<any>(null);
  const [budget, setBudget] = useState<string[]>([]);
  const [companies, setCompanies] = useState<Array<{ id: number; companyNo: string; companyName: string }>>([]);
  const [companyOptions, setCompanyOptions] = useState<Array<{ label: string; key: string }>>([]);
  const [storageLocationOptions, setStorageLocationOptions] = useState<string[]>([]);
  const [hPhraseMap, setHPhraseMap] = useState<Record<string, string>>({});
  const [pPhraseMap, setPPhraseMap] = useState<Record<string, string>>({});
  const [hPhraseOptions, setHPhraseOptions] = useState<Array<{ label: string; key: string }>>([]);
  const [pPhraseOptions, setPPhraseOptions] = useState<Array<{ label: string; key: string }>>([]);

  const [shareInitialValues] = useState<any>({
    slot1Start: "",
    slot1End: "",
    slot2Start: "",
    slot2End: "",
    slot3Start: "",
    slot3End: "",
  });

  function normalizeKeysToFormIds(input: Record<string, any>): Record<string, any> {
    const keyMapping: Record<string, string> = {
      productid: "productid",
      productname: "productname",
      catalogue: "catalogue",
      companyname: "companyname",
      quantity: "quantity",
      expirydate: "expiryDate",
      companyinternalno: "companyInternalNo",
      sapmaterialno: "sapMaterialNo",
      saporderno: "sapOrderNo",
      sapordernumber: "sapOrderNo",
      weightvolsubqty: "weightvolsubqty",
      wvsubqty: "weightvolsubqty",
      budgetno: "budgetno",
      orderdate: "orderdate",
      orderedby: "orderedby",
      concentration: "concentration",
      price: "price",
      remarks: "remarks",
      remark: "remarks",
      casnumber: "casnumber",
      hazardoussubstance: "hazardousSubstance",
      cmrsubstance: "cmrSubstance",
      skinresorptive: "skinResorptive",
      ghssymbols: "ghsSymbols",
      ghssignalword: "ghsSignalWord",
      hphrases: "hPhrases",
      pphrases: "pPhrases",
      substitutioncheck: "substitutionCheck",
      substitutionoption: "substitutionOption",
      storagelocation: "storageLocation",
      applicationofhazardoussubstance: "applicationOfHazardousSubstance",
      concentrationworkingvolume: "concentrationWorkingVolume",
      labnoworkingwithchemical: "labNoWorkingWithChemical",
      numberofemployees: "numberOfEmployees",
      handlingdurationgreater15min: "handlingDurationGreater15Min",
      hazardousduetoskincontact: "hazardousDueToSkinContact",
      groupname: "groupName",
      filename: "filename",
      filetype: "filetype",
      createdat: "createdAt",
    };

    const result: Record<string, any> = {};

    Object.keys(input).forEach((key) => {
      const normalizedKey = keyMapping[key.toLowerCase()] || key;
      let value = input[key];

      if (typeof value === "string" && value.startsWith("[") && value.endsWith("]")) {
        try {
          value = JSON.parse(value);
        } catch {
          /* ignore invalid JSON */
        }
      }
     if (normalizedKey === "hPhrases" || normalizedKey === "pPhrases")
      {
        value = getPhraseList(value);
      }
      if (value === "true") value = "Yes";
      if (value === "false") value = "No";

      result[normalizedKey] = value;
    });

    return result;
  }

  const mapFineProductToOrder = (product: any, userRole?: any) => ({
    productId: product.productid || "",
    productname: product.productname || "",
    catalogue: product.catalogue || "",
    companyName: product.companyName || product.companyname || "",
    companyname: product.companyName || product.companyname || "",
    quantity: product.quantity || "",
    expiryDate: product.expiryDate || "",
    companyInternalNo: product.companyInternalNo || "",
    sapMaterialNo: product.sapMaterialNo || "",
    sapOrderNo: product.sapOrderNo || product.saporderno || "",
    wvsubqty: product.wvsubqty || product.weightvolsubqty || "",
    //weightvolsubqty: product.wvsubqty || product.weightvolsubqty || "",
    weightvolsubqty: product.weightvolsubqty || "",
    budgetno: product.budgetno || "",
    orderdate: product.orderDate || product.orderdate || formatDate(new Date().toISOString(), "MM-DD-YYYY"),
orderDate: product.orderDate || product.orderdate || formatDate(new Date().toISOString(), "MM-DD-YYYY"),
    concentration: product.concentration || "",
    price: Number(product.price) || 0,
    remarks: product.remarks || "",
    casnumber: product.casnumber || "",
    hazardousSubstance: product.hazardousSubstance || "",
    cmrSubstance: product.cmrSubstance || "",
    skinResorptive: product.skinResorptive || "",
    storageLocation: product.storageLocation || "",
    // Chemical Risk Assessment — carry these over when ordering from inventory,
    // otherwise the new order loses them and the order details page shows "-".
    applicationOfHazardousSubstance: product.applicationOfHazardousSubstance || "",
    concentrationWorkingVolume: product.concentrationWorkingVolume || "",
    labNoWorkingWithChemical: product.labNoWorkingWithChemical || "",
    numberOfEmployees: product.numberOfEmployees || "",
    handlingDurationGreater15Min: product.handlingDurationGreater15Min || "",
    hazardousDueToSkinContact: product.hazardousDueToSkinContact || "",
    orderedby: product.orderedby || userRole?.name || "",
    ghsSymbols: product.ghsSymbols || [],
    ghsSignalWord: product.ghsSignalWord || [],
    hPhrases: getPhraseList(product.hPhrases),
    pPhrases: getPhraseList(product.pPhrases),
    substitutionCheck: product.substitutionCheck || "",
    substitutionOption: product.substitutionOption || "",
    filename: product.filename || "",
    filetype: product.filetype || "",
    groupName: userRole?.groupName || "",
    status: product.status || "Pending",
    approved: false,
    approvalStatusDate: product.orderdate || "",
    createdAt: product.createdAt || new Date().toISOString(),
    updatedAt: product.updatedAt || new Date().toISOString(),
    createdBy: userRole?.name || "",
    updatedBy: userRole?.name || "",
    role: userRole?.role || "",
  });

  function mapToModifyApiPayload(product: any): any {
    return {
      productId: product.productId || product.productid || 0,
      productname: product.productname || "",
      //companyName: product.companyName || product.companyname || "",
    companyname: product.companyName || product.companyname || "",
      quantity: product.quantity || "",
      expiryDate: product.expiryDate,
      companyInternalNo: product.companyInternalNo || product.companyinternalno || "",
      sapMaterialNo: product.sapMaterialNo || product.sapmaterialno || "",
      sapOrderNo: product.sapOrderNo || product.saporderno || "",
      wvsubqty: product.weightvolsubqty || product.wvsubqty || "",
      budgetno: product.budgetno || "",
      orderdate: product.orderdate,
      orderedby: userRole?.name || "",
      concentration: product.concentration || "",
      amount: Number(product.amount) || Number(product.price) || 0,
      price: Number(product.price) || 0,
      qtypriceordered:
        product.quantity && product.price
          ? `${product.quantity}x${product.price}`
          : "",
      remarks: product.remarks || "",
      casnumber: product.casnumber || "",
      hazardousSubstance: product.hazardousSubstance || "",
      cmrSubstance: product.cmrSubstance || "",
      skinResorptive: product.skinResorptive || "",
      ghsSymbols: Array.isArray(product.ghsSymbols)
        ? product.ghsSymbols
        : typeof product.ghsSymbols === "string"
        ? [product.ghsSymbols]
        : [],
      ghsSignalWord: Array.isArray(product.ghsSignalWord)
        ? product.ghsSignalWord
        : typeof product.ghsSignalWord === "string"
        ? [product.ghsSignalWord]
        : [],
      hPhrases: getPhraseList(product.hPhrases),
      pPhrases: getPhraseList(product.pPhrases),
      substitutionCheck: product.substitutionCheck || "",
      substitutionOption: product.substitutionOption || "",
      storageLocation: product.storageLocation || "",
      applicationOfHazardousSubstance: product.applicationOfHazardousSubstance || "",
      concentrationWorkingVolume: product.concentrationWorkingVolume || "",
      labNoWorkingWithChemical: product.labNoWorkingWithChemical || "",
      numberOfEmployees: product.numberOfEmployees || "",
      handlingDurationGreater15Min: product.handlingDurationGreater15Min || "",
      hazardousDueToSkinContact: product.hazardousDueToSkinContact || "",
      priority: product.priority || "Normal",
      received: product.received || "Pending",
      catalogue: product.catalogue || "",
      createdAt: product.createdAt || new Date().toISOString(),
      fileName: product.fileName || product.filename || "",
      fileType: product.fileType || product.filetype || "",
      fileContent: product.fileContent || [],
      groupName: userRole?.groupName || product.groupName || "",
      updatedAt: product.updatedAt || new Date().toISOString(),
      createdBy: userRole?.name || "",
      updatedBy: userRole?.name || "",
      role: userRole?.role || "",
    };
  }

  const ghsImageMap: Record<string, string> = {
    "Explosive": "/ghs/ghs_001.jpg",
    "Flammable": "/ghs/ghs_002.jpg",
    "Oxidizing": "/ghs/ghs_003.jpg",
    "Corrosive": "/ghs/ghs_005.jpg",
    "Toxic": "/ghs/ghs_006.jpg",
    "Harmful": "/ghs/ghs_007.jpg",
    "Gas under pressure": "/ghs/ghs_008.jpg",
    "Environmental hazard": "/ghs/ghs_009.jpg",
  };

  const fetchData = async () => {
    if (!id) return;
    try {
      const result = await dispatch(getFineChemicalById(parseInt(id))).unwrap();
      if (result?.data?.list?.length) {
        const normalized = normalizeKeysToFormIds(result.data.list[0]);
        setProduct(normalized);
        setupdateProd(mapToModifyApiPayload(normalized));
        // Seed the "Add Order from inventory" form with today's order date
        setOrder({ ...mapFineProductToOrder(normalized, userRole), orderdate: new Date().toLocaleDateString("en-CA") });
      }
    } catch (err) {
      console.error("Error fetching product:", err);
    }
  };

  // Only Lab Management can delete barcodes (consistent with edit/delete rules).
  const isLabManager = userRole?.role === "labMgmt";

  // Splits the stored comma-separated barcodeInfo into individual barcodes.
  const splitBarcodes = (barcodeInfo: string): string[] =>
    (barcodeInfo || "")
      .split(",")
      .map((b) => b.trim())
      .filter((b) => b.length > 0);

  // Deletes one barcode: archives that unit and lowers the quantity by one.
  const handleDeleteBarcode = async (barcode: string) => {
    const productId = product?.productId || product?.productid || id;
    if (!productId) return;

    const confirmed = window.confirm(
      `Delete barcode "${barcode}"?\nThis archives that one unit and reduces the quantity by 1.`
    );
    if (!confirmed) return;

    try {
      const result = await dispatch(
        deleteFineChemicalBarcode({ productId: Number(productId), barcode })
      ).unwrap();

      if (result?.itemRemoved) {
        alert("Last unit deleted. The item has been moved to archives.");
        navigate("/inventory/fine-chemicals");
      } else {
        fetchData(); // refresh the barcode list and quantity
      }
    } catch (err) {
      console.error("Delete barcode failed:", err);
      alert("Failed to delete barcode.");
    }
  };

  const fetchBudget = async () => {
    try {
      const result = await dispatch(getBudgetList(userRole)).unwrap();
      const formattedOptions = result.data.list
        .filter((item: any) => item.groupName && item.budgetno)
        .map((item: any) => ({
          label: `${item.groupName}-${item.budgetno}`,
          key: item.budgetno,
        }));
      setBudget(formattedOptions);
    } catch (error) {
      setBudget(["Budget"]);
    }
  };

  const fetchCompanies = async () => {
    try {
      const result = await dispatch(getCompanies()).unwrap();
      setCompanies(result);
      setCompanyOptions(
        result.map((c: any) => ({ label: c.companyName, key: c.companyName }))
      );
    } catch (error) {
      console.error("Failed to fetch companies:", error);
    }
  };

  const handleCompanyFieldChange = (id: string, value: any): Partial<Record<string, any>> | void => {
    if (id === "companyname" || id === "companyName") {
      const selected = companies.find((c) => c.companyName === value);
      if (selected) {
        return {
          companyInternalNo: selected.companyNo,
          companyinternalno: selected.companyNo,
        };
      }
    }
  };

  const fetchStorageLocations = async () => {
    try {
      const result = await dispatch(getStorageLocations()).unwrap();
      setStorageLocationOptions(result.map((s: any) => s.storageLocation));
    } catch (error) {
      console.error("Failed to fetch storage locations:", error);
    }
  };

  const fetchHPhrases = async () => {
    try {
      const result = await dispatch(getHPhrases()).unwrap();
      const map: Record<string, string> = {};
      result.forEach((h: any) => { map[h.phraseCode] = h.phraseDescription; });
      setHPhraseMap(map);
      setHPhraseOptions([{ label: "None", key: "None" }, ...result.map((h: any) => ({ label: `${h.phraseCode} - ${h.phraseDescription}`, key: h.phraseCode }))]);
    } catch (e) { console.error("Failed to fetch H-Phrases:", e); }
  };

  const fetchPPhrases = async () => {
    try {
      const result = await dispatch(getPPhrases()).unwrap();
      const map: Record<string, string> = {};
      result.forEach((p: any) => { map[p.phraseCode] = p.phraseDescription; });
      setPPhraseMap(map);
      setPPhraseOptions([{ label: "None", key: "None" }, ...result.map((p: any) => ({ label: `${p.phraseCode} - ${p.phraseDescription}`, key: p.phraseCode }))]);
    } catch (e) { console.error("Failed to fetch P-Phrases:", e); }
  };

  useEffect(() => {
    fetchData();
    fetchBudget();
    fetchCompanies();
    fetchStorageLocations();
    fetchHPhrases();
    fetchPPhrases();
  }, [dispatch, id]);

  const handleOrder = () => {
  const today = new Date().toLocaleDateString("en-CA"); // "YYYY-MM-DD" required by <input type="date">
  setOrder((prev: any) => ({
    ...(prev || mapFineProductToOrder(product || {}, userRole)),
    orderdate: today,
  }));
  setIsModalOpen(true);
};
  const handleUpdate = () => setIsProductModalOpen(true);

  const handleShare = async () => {
    setShareError(null);
    try {
      const profileResult = await dispatch(getProfile(userRole.id)).unwrap();
      const profileData = profileResult?.data;

      const isProfileIncomplete =
        !profileData ||
        !profileData.firstName ||
        !profileData.email ||
        !profileData.addressLine1 ||
        !profileData.city ||
        !profileData.labName;

      if (isProfileIncomplete) {
        setProfileMissing(true);
      } else {
        setProfileMissing(false);
      }
      setIsShareModalOpen(true);
    } catch (error) {
      setProfileMissing(true);
      setIsShareModalOpen(true);
    }
  };

  const handleShareSubmit = async (formData: Record<string, any>) => {
    const localProfile = JSON.parse(localStorage.getItem("profile") || "{}");

    try {
      // ✅ Helper for slot creation
    const buildSlot = (
      slotNumber: number,
      day: string,
      fromTime: string,
      toTime: string
    ) => {

      // Skip empty optional slots
      if (!day || !fromTime || !toTime) {
        return null;
      }

      const today = new Date()
        .toISOString()
        .split("T")[0];

      return {
        timeSlotId: slotNumber,
        slotNumber,

        day,

        fromTime,
        toTime,

        startTime: new Date(
          `${today}T${fromTime}`
        ).toISOString(),

        endTime: new Date(
          `${today}T${toTime}`
        ).toISOString(),

        date: today,

        time: `${fromTime} - ${toTime}`,
      };
    };

    // ✅ Build slots array
    const timeSlots = [

      buildSlot(
        1,
        formData.slot1Day,
        formData.slot1FromTime,
        formData.slot1ToTime
      ),

      buildSlot(
        2,
        formData.slot2Day,
        formData.slot2FromTime,
        formData.slot2ToTime
      ),

      buildSlot(
        3,
        formData.slot3Day,
        formData.slot3FromTime,
        formData.slot3ToTime
      ),

    ].filter(Boolean);

    const payload = {

      productId: Number(id),

      quantity: Number(formData.quantity),

      inventoryType: "fineChemicals",

      timeSlots,

      // ✅ USER
      user: {

        id: userRole?.id || 0,

        userId: userRole?.userId || "",

        email: userRole?.email || "",

        name: userRole?.name || "",

        role: userRole?.role || "",

        groupName:
          userRole?.groupName || "",

        status:
          userRole?.status || "",
      },

      // ✅ ADDRESS
      address: {

        line1:
          localProfile?.address?.line1 ||
          localProfile?.addressLine1 ||
          "",

        line2:
          localProfile?.address?.line2 ||
          localProfile?.addressLine2 ||
          "",

        city:
          localProfile?.address?.city ||
          localProfile?.city ||
          "",

        state:
          localProfile?.address?.state ||
          localProfile?.state ||
          "",

        postalCode:
          localProfile?.address?.postalCode ||
          localProfile?.postalCode ||
          "",

        country:
          localProfile?.address?.country ||
          localProfile?.country ||
          "",
      },
    };

    console.log(
      "🚀 FINAL SHARE PAYLOAD:",
      payload
    );

      setShareError(null);
      await dispatch(shareProduct(payload)).unwrap();
      alert("Product shared successfully!");
      setIsShareModalOpen(false);
      navigate("/sharing");
    } catch (error) {
      console.error("Share failed:", error);
      // Surface the backend's real message (e.g. "exceeds available stock")
      const message =
        typeof error === "string"
          ? error
          : (error as any)?.message || "Failed to share product.";
      setShareError(message);
    }
  };

  const handleOrderSubmit = useCallback(
    async (formData: Record<string, any>) => {
      formData.productid = product.productid;
      formData.orderedby = userRole.name;
      formData.groupName = userRole.groupName;
      formData.role = userRole.role;

      try {
        const rawAttachment = formData.attachment;
        const filesArray: File[] = Array.isArray(rawAttachment)
          ? rawAttachment.filter((f: any) => f instanceof File)
          : rawAttachment instanceof File ? [rawAttachment] : [];
        delete formData.attachment;

        const orderData = mapFineProductToOrder(formData, userRole);
        const payload = new FormData();
        payload.append("order", JSON.stringify(orderData));

        filesArray.forEach((file) => {
          payload.append("files", file, file.name); // backend @RequestPart("files")
        });

        await dispatch(addFineChemicalOrder(payload)).unwrap();
        alert("Order placed successfully!");
        setIsModalOpen(false);
        navigate(`/orders`);
      } catch (error: any) {
        const msg = error?.response?.data?.message || error?.message || String(error);
        console.error("Fine chemical order failed:", msg, error);
        alert("Failed to place order: " + msg);
      }
    },
    [product, userRole, dispatch, navigate]
  );


const handleUpdateSubmit = async (formData: any) => {
  try {
    const rawPayload = mapToModifyApiPayload(formData);

    // Strip extra fields not in the backend DTO
    const {
      companyName,
      createdBy,
      updatedAt,
      updatedBy,
      role,
      hPhrases,
      pPhrases,
      ...rest
    } = rawPayload;

    const cleanPayload: any = {
      ...rest,
      fileContent: null,
      gethPhrases: hPhrases || [],
      getpPhrases: pPhrases || [],
      createdAt: rawPayload.createdAt
        ? new Date(rawPayload.createdAt).toISOString()
        : new Date().toISOString(),
      hazardousSubstance:
        rawPayload.hazardousSubstance === "Yes"
          ? true
          : rawPayload.hazardousSubstance === "No"
          ? false
          : rawPayload.hazardousSubstance,
      cmrSubstance:
        rawPayload.cmrSubstance === "Yes"
          ? true
          : rawPayload.cmrSubstance === "No"
          ? false
          : rawPayload.cmrSubstance,
      skinResorptive:
        rawPayload.skinResorptive === "Yes"
          ? true
          : rawPayload.skinResorptive === "No"
          ? false
          : rawPayload.skinResorptive,
    };

    const updated = await dispatch(editFineChemicals(cleanPayload)).unwrap();
    const responseData = updated?.data?.list?.[0] || updated?.data || updated;

    if (responseData && typeof responseData === "object") {
      const normalizedFromResponse = normalizeKeysToFormIds(responseData);
      setProduct(normalizedFromResponse);
      setupdateProd(mapToModifyApiPayload(normalizedFromResponse));
    } else {
      await fetchData();
    }

    setIsProductModalOpen(false);
    alert("Product updated successfully!");
  } catch (error) {
    console.error("Update failed:", error);
    alert("Failed to update product.");
  }
};


  
  const handleDownloadAttachment = async () => {
    if (!id) { console.error("No product ID"); return; }
    console.log("Downloading attachment for product id:", id);
    console.log("Product filename:", product?.filename || product?.fileName);
    try {
      const fileUrl = await dispatch(downloadPDFFineChecm(Number(id))).unwrap();
      console.log("File URL received:", fileUrl);
      if (fileUrl) {
        const fileName = product?.filename || product?.fileName || "attachment";
        const link = document.createElement("a");
        link.href = fileUrl;
        link.setAttribute("download", fileName);
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
          document.body.removeChild(link);
          URL.revokeObjectURL(fileUrl);
        }, 100);
      } else {
        alert("No attachment found for this product.");
      }
    } catch (error: any) {
      console.error("Download failed:", error);
      console.error("Error details:", error?.message, error?.response?.status, error?.response?.data);
      alert(`Download failed: ${error?.message || "Unknown error"}`);
    }
  };

  const getValue = (value: any) =>
    value === null || value === undefined || value === "" ? "-" : value;

  const formatDate = (dateStr: string, format: string): string => {
    if (!dateStr) return "N/A";
    const date = new Date(dateStr);
    const map: Record<string, string> = {
      DD: date.getDate().toString().padStart(2, "0"),
      MM: (date.getMonth() + 1).toString().padStart(2, "0"),
      YYYY: date.getFullYear().toString(),
    };
    return format.replace(/DD|MM|YYYY/g, (key) => map[key]);
  };

  return (
    <>
      {error && <div className="error-message">Error: {error}</div>}
      {!loading && product ? (
        <>
          <div className="pd-page">
            {/* Header */}
            <div className="pd-header">
              <div className="pd-title-block">
                <span className="pd-breadcrumb">Fine Chemicals</span>
                <h2 className="pd-product-name">{getValue(product.productname)}</h2>
              </div>
              <div className="pd-actions">
                <Button className="pd-btn pd-btn-outline" onClick={handleShare}>
                  <i className="fa fa-share-alt me-1" /> Share
                </Button>
                {userRole?.role === "labMgmt" && (
                  <Button className="pd-btn pd-btn-outline" onClick={handleUpdate}>
                    <i className="fa fa-edit me-1" /> Update
                  </Button>
                )}
                <Button className="pd-btn pd-btn-primary" onClick={handleOrder}>
                  <i className="fa fa-plus me-1" /> Add Order
                </Button>
              </div>
            </div>

            <div className="pd-grid">

              {/* Product Info */}
              <div className="pd-card">
                <div className="pd-card-header">
                  <i className="fa fa-flask pd-card-icon" />
                  <span>Product Info</span>
                </div>
                <div className="pd-fields">
                  <div className="pd-field">
                    <span className="pd-label">Catalogue</span>
                    <span className="pd-value">{getValue(product.catalogue)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Company</span>
                    <span className="pd-value">{getValue(product.companyname)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">CAS Number</span>
                    <span className="pd-value">{getValue(product.casnumber)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Concentration</span>
                    <span className="pd-value">{getValue(product.concentration)}</span>
                  </div>
                </div>
              </div>

              {/* IDs */}
              <div className="pd-card">
                <div className="pd-card-header">
                  <i className="fa fa-barcode pd-card-icon" />
                  <span>IDs</span>
                </div>
                <div className="pd-fields">
                  <div className="pd-field">
                    <span className="pd-label">Quantity</span>
                    <span className="pd-value pd-badge">{getValue(product.quantity)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Weight / Vol / Sub QTY</span>
                    <span className="pd-value">{getValue(product.weightvolsubqty)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Company Internal No</span>
                    <span className="pd-value">{getValue(product.companyInternalNo)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">SAP Material No</span>
                    <span className="pd-value">{getValue(product.sapMaterialNo)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">SAP Order No</span>
                    <span className="pd-value">{getValue(product.sapOrderNo)}</span>
                  </div>
                  {product.sourceOrderId && (
                    <div className="pd-field">
                      <span className="pd-label">Source Order ID</span>
                      <span className="pd-value">{product.sourceOrderId}</span>
                    </div>
                  )}
                  {product.pdMessage && (
                    <div className="pd-field">
                      <span className="pd-label">Message from PD</span>
                      <span className="pd-value">{product.pdMessage}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Financials */}
              <div className="pd-card">
                <div className="pd-card-header">
                  <i className="fa fa-euro-sign pd-card-icon" />
                  <span>Financials</span>
                </div>
                <div className="pd-fields">
                  <div className="pd-field">
                    <span className="pd-label">Budget No</span>
                    <span className="pd-value">{getValue(product.budgetno)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Order Date</span>
                    <span className="pd-value">{formatDate(product.orderdate, "DD-MM-YYYY")}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Expiry date</span>
                    <span className="pd-value pd-expiry">{formatDate(product.expiryDate, "DD-MM-YYYY")}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Ordered By</span>
                    <span className="pd-value">{getValue(product.orderedby)}</span>
                  </div>
                </div>
              </div>

              {/* Hazard Info */}
              <div className="pd-card">
                <div className="pd-card-header">
                  <i className="fa fa-exclamation-triangle pd-card-icon" />
                  <span>Hazard Info</span>
                </div>
                <div className="pd-fields">
                  <div className="pd-field">
                    <span className="pd-label">Hazardous Substance</span>
                    <span className="pd-value">{getValue(product.hazardousSubstance)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">CMR Substance</span>
                    <span className="pd-value">{getValue(product.cmrSubstance)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Skin Resorptive</span>
                    <span className="pd-value">{getValue(product.skinResorptive)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Signal Words</span>
                    <span className="pd-value">
                      {Array.isArray(product.ghsSignalWord) ? product.ghsSignalWord.join(", ") : getValue(product.ghsSignalWord)}
                    </span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">GHS Symbols</span>
                    <span className="pd-value">
                      {Array.isArray(product.ghsSymbols) && product.ghsSymbols.length > 0
                        ? product.ghsSymbols.map((symbol: any, idx: any) => (
                            <img key={idx} src={ghsImageMap[symbol]} alt={symbol} style={{ width: 40, height: 40, marginRight: 6 }} />
                          ))
                        : "-"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Safety Phrases — full width */}
              <div className="pd-card pd-card-full">
                <div className="pd-card-header">
                  <i className="fa fa-shield-alt pd-card-icon" />
                  <span>Safety Phrases</span>
                </div>
                <div className="pd-fields">
                  <div className="pd-field">
                    <span className="pd-label">H-Phrases</span>
                    <span className="pd-value" style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
  {(() => {
    const hPhrasesList = getPhraseList(product.hPhrases);
    return hPhrasesList.length > 0 ? (
      hPhrasesList.map((code: string, idx: number) => (
        <div key={idx} style={{ margin: 0, padding: 0 }}>
          <strong>{code}</strong>
          {hPhraseMap[code] && (
            <span style={{ color: "#555", marginLeft: "8px" }}>
              — {hPhraseMap[code]}
            </span>
          )}
        </div>
      ))
    ) : (
      "-"
    );
  })()}
</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">P-Phrases</span>
                    <span className="pd-value" style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
  {(() => {
    const pPhrasesList = getPhraseList(product.pPhrases);
    return pPhrasesList.length > 0 ? (
      pPhrasesList.map((code: string, idx: number) => (
        <div key={idx} style={{ margin: 0, padding: 0 }}>
          <strong>{code}</strong>
          {pPhraseMap[code] && (
            <span style={{ color: "#555", marginLeft: "8px" }}>
              — {pPhraseMap[code]}
            </span>
          )}
        </div>
      ))
    ) : (
      "-"
    );
  })()}
</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Substitution Check</span>
                    <span className="pd-value">{getValue(product.substitutionCheck)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Substitution Option</span>
                    <span className="pd-value">{getValue(product.substitutionOption)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Storage Location</span>
                    <span className="pd-value">{getValue(product.storageLocation)}</span>
                  </div>
                </div>
              </div>

              {/* Chemical Risk Assessment — full width */}
              <div className="pd-card pd-card-full">
                <div className="pd-card-header">
                  <i className="fa fa-biohazard pd-card-icon" />
                  <span>Chemical Risk Assessment</span>
                </div>
                <div className="pd-fields">
                  <div className="pd-field">
                    <span className="pd-label">Application of Hazardous Substance</span>
                    <span className="pd-value">{getValue(product.applicationOfHazardousSubstance)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Concentration / Working Volume</span>
                    <span className="pd-value">{getValue(product.concentrationWorkingVolume)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Lab No. Working with this Chemical</span>
                    <span className="pd-value">{getValue(product.labNoWorkingWithChemical)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">No. of Employees Working with this Chemical</span>
                    <span className="pd-value">{getValue(product.numberOfEmployees)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Handling Duration &gt; 15min/day?</span>
                    <span className="pd-value">{getValue(product.handlingDurationGreater15Min)}</span>
                  </div>
                  <div className="pd-field">
                    <span className="pd-label">Hazardous Due to Skin Contact?</span>
                    <span className="pd-value">{getValue(product.hazardousDueToSkinContact)}</span>
                  </div>
                </div>
              </div>

              {/* Delivery Info — only shown when populated from a delivered order */}
              {(product.storageLocation || product.orderType || product.barcodeInfo) && (
                <div className="pd-card pd-card-full">
                  <div className="pd-card-header">
                    <i className="fa fa-truck pd-card-icon" />
                    <span>Delivery Info</span>
                  </div>
                  <div className="pd-fields">
                    {product.storageLocation && (
                      <div className="pd-field">
                        <span className="pd-label">Storage Location</span>
                        <span className="pd-value">{product.storageLocation}</span>
                      </div>
                    )}
                    {product.orderType && (
                      <div className="pd-field">
                        <span className="pd-label">Order Type</span>
                        <span className="pd-value" style={{ textTransform: "capitalize" }}>{product.orderType}</span>
                      </div>
                    )}
                    {product.barcodeInfo && (() => {
                      const barcodes = splitBarcodes(product.barcodeInfo);
                      return (
                        <div className="pd-field" style={{ alignItems: "flex-start" }}>
                          <span className="pd-label">Barcodes</span>
                          <div className="pd-value" style={{ width: "100%" }}>
                            <div style={{ fontSize: "0.8rem", color: "#6e7680", marginBottom: "6px" }}>
                              {barcodes.length} barcode{barcodes.length === 1 ? "" : "s"}
                            </div>
                            {barcodes.map((bc: string, index: number) => (
                              <div
                                key={index}
                                style={{ display: "flex", alignItems: "center", gap: "8px", padding: "4px 0" }}
                              >
                                {isLabManager && (
                                  <button
                                    className="btn btn-sm btn-outline-danger"
                                    title="Delete this barcode (archives the unit)"
                                    onClick={() => handleDeleteBarcode(bc)}
                                  >
                                    <i className="fa fa-trash" />
                                  </button>
                                )}
                                <span>{bc}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* Attachment — full width */}
              <div className="pd-card pd-card-full">
                <div className="pd-card-header">
                  <i className="fa fa-paperclip pd-card-icon" />
                  <span>Attachment</span>
                </div>
                <div className="pd-attachment">
                  {/* Multi-attachment manager: Lab Management can add/remove files
                      directly here (no need to use the Update form). */}
                  <AttachmentManager
                    module="finechemical"
                    id={product.productId || product.productid || id}
                    canEdit={isLabManager}
                    maxFiles={5}
                  />
                  {/* Legacy single-file attachment (older records stored one file
                      inline). Show a download link for it when present. */}
                  {(product.filename || product.fileName) && (
                    <div style={{ marginTop: 10 }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={handleDownloadAttachment}
                      >
                        <i className="fa fa-download me-1" /> Download older attachment
                      </button>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        </>
      ) : (
        <p>Loading...</p>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Fine Chemical Product Order">
        <ReusableForm
          formConfig={addOrderFineChemicalFormConfig(budget || [], companyOptions, storageLocationOptions, hPhraseOptions, pPhraseOptions)}
          initialValues={order || {}}
          onSubmit={handleOrderSubmit}
          onFieldChange={handleCompanyFieldChange}
        />
      </Modal>

      <Modal isOpen={isProductModalOpen} onClose={() => { setIsProductModalOpen(false); fetchData(); }} title="Update Fine Chemical Product">
        <ReusableForm
          formConfig={updateProductFormConfig(budget || [], companyOptions, storageLocationOptions, hPhraseOptions, pPhraseOptions)}
          initialValues={updateProd || {}}
          onSubmit={handleUpdateSubmit}
          onFieldChange={handleCompanyFieldChange}
        />
        <hr style={{ margin: "20px 0" }} />

  <div className="mb-3">
    <h6 style={{ fontWeight: 600, marginBottom: "10px" }}>Attachments</h6>
    <AttachmentManager
      module="finechemical"
      id={product?.productId || product?.productid || id}
      canEdit={isLabManager}
      maxFiles={5}
    />
  </div>
      </Modal>

      <Modal isOpen={isShareModalOpen} onClose={() => setIsShareModalOpen(false)} title="Share Product">
        {profileMissing ? (
          <div>
            <p style={{ color: "red", fontWeight: "bold" }}>Please update profile details before sharing.</p>
            <Button className="btn-color" onClick={() => navigate("/profile")}>Update Profile</Button>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: "20px", border: "1px solid #ddd", padding: "15px", borderRadius: "8px" }}>
              <h5><b>Product Details</b></h5>
              <p><b>Name:</b> {getValue(product?.productname)}</p>
              <p><b>Company:</b> {getValue(product?.companyname)}</p>
              <p><b>Catalogue:</b> {getValue(product?.catalogue)}</p>
              <p><b>Quantity:</b> {getValue(product?.quantity)}</p>
            </div>

            {shareError && (
              <div
                className="alert alert-danger py-2 mb-2 w-100"
                role="alert"
                style={{ whiteSpace: "normal", wordBreak: "break-word" }}
              >
                {shareError}
              </div>
            )}

            {(Number(product?.quantity) || 0) <= 0 ? (
              <p style={{ color: "red", fontWeight: "bold" }}>
                Nothing left to share — the available quantity is 0.
              </p>
            ) : (
              <ReusableForm formConfig={sharingRequestFormConfig(Number(product?.quantity) || 0)} initialValues={shareInitialValues} onSubmit={handleShareSubmit} />
            )}
          </>
        )}
      </Modal>
    </>
  );
};

export default FineChemicalsDetails;