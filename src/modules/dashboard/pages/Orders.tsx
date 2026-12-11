import { useEffect, useRef, useState } from "react";
import { Button } from "react-bootstrap";
import DynamicTable from "../../../shared/components/DynamicTable";
import Modal from "../../../shared/components/Modal";
import useAppDispatch from "../../../shared/hooks/useAppDispatch";
import { useAppSelector } from "../../../shared/hooks/customHooks";
import { addOrder, approveAdmin, approvelabMgmt, deliveredPOD, downloadPDF, downloadAllOrders, addFineChemicalOrder, editFineChemicalOrder, editOrder, fetchOrders, fetchOrdersOD, getBudgetList, getCompanies, getStorageLocations, getGroupNames, orderedPOD, rejectAdmin, rejectlabMgmt, getHPhrases, getPPhrases } from "../dashboardSlice";
import DateRangeFilter from "../../../shared/components/DateRangeFilter";
import type { DateRange } from "../../../shared/components/DateRangeFilter";
import ReusableForm from "../../../shared/components/ReusableForm";
import addOrderFormConfig from "../../../shared/config/addOrderFormConfig";
import addOrderFineChemicalFormConfig from "../../../shared/config/addOrderFineChemicalFormConfig";
import UpdateOrderFormConfigFine from '../../../shared/config/UpdateOrderFormConfigFine';
import UpdateOrderFormConfig from '../../../shared/config/UpdateOrderFormConfig';
import AttachmentList from '../../../shared/components/AttachmentList';
import AttachmentManager from '../../../shared/components/AttachmentManager';

// Define interface for a column in the table
interface OrderColumn {
  key: string;
  label: string;
  sortable?: boolean;
  filterable?: boolean;
  isDate?: boolean;
  onClick?: (row: any) => void;
  hidden: any;
}

// Define interface for an individual order
interface Order {
  orderId: number;
  productId: number;
  productname: string;
  catalogue: string;
  companyName: string;
  sapmaterialno: string;
  sapOrderNumber?: string;
  quantity: number;
  budgetno: string;
  price: string;
  remark: string;
  approved: boolean;
  approvalStatusDate: string;
  adminName: string;
  userName: string;
  status: string;
  attachment: string;
  fileName: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  orderedby?: string;
  addedby?: string;
  updatedBy: string;
  groupName: string;
  inventoryType?: string; // Added property to fix error
  labApproved: boolean; // Added property to fix error
  adminApproved: boolean; // Added property to fix error
  companyInternalNo?: string; // Added property to fix error
  weightvolsubqty?: string; // Added property to fix error
  casnumber?: string; // Added property to fix error
  hazardousSubstance?: string; // Added property to fix error
  cmrSubstance?: string; // Added property to fix error
  skinResorptive?: string; // Added property to fix error
  ghsSymbols?: any[]; // Added property to fix error
  ghsSignalWord?: any[]; // Added property to fix error
  hPhrases?: string; // Added property to fix error
  pPhrases?: string; // Added property to fix error
  substitutionCheck?: string; // Added property to fix error
  substitutionOption?: string; // Added property to fix error
  storageLocation?: string; // Added property to fix error
  orderdate?: string; // Added property to fix error
  concentration?: string; // Added property to fix error
  expiryDate?: string; // Added property to fix error
  pdMessage?: string;
}

// Define interface for pagination
interface Pagination {
  currentPage: number;
  pageSize: number;
  totalPages: number;
  totalRecords: number;
}

// Define the main order data structure
interface OrderData {
  columns: OrderColumn[];
  list: Order[];
  pagination: Pagination;
}

const defaultPagination: Pagination = {
  currentPage: 1,
  pageSize: 10,
  totalPages: 1,
  totalRecords: 0,
};

const initialData: Order = {
  orderId: 0,
  productname: "",
  catalogue: "", // fixed from catalogue
  companyName: "",
  sapmaterialno: "",
  sapOrderNumber: "",
  quantity: 0,
  budgetno: "",
  price: "",
  remark: "",
  approved: false,
  approvalStatusDate: "",
  adminName: "",
  userName: "",
  status: "",
  attachment: "",
  fileName: "",
  createdAt: "",
  updatedAt: "",
  createdBy: "",
  updatedBy: "",
  groupName: "",
  inventoryType: "",
  labApproved: null as any,
  adminApproved: null as any,
  companyInternalNo: "",
  weightvolsubqty: "",
  casnumber: "",
  hazardousSubstance: "",
  cmrSubstance: "",
  skinResorptive: "",
  ghsSymbols: [],
  ghsSignalWord: [],
  hPhrases: "",
  pPhrases: "",
  substitutionCheck: "",
  substitutionOption: "",
  storageLocation: "",
  orderdate: "",
  expiryDate: "",
  concentration: "",
  productId: 0
};

const initialGeneralInventoryData = {
  // productName: "",
  // catalogue: "",
  // companyName: "",
  // quantity: "",
  // priority: "",
  // received: "",
  // remark: "",
  // expiryDate: "",
  productname: "",
  catalogue: "",
  companyname: "",
  quantity: "",
  companyinternalno: "",
  sapmaterialno: "",
  weightvolsubqty: "",
  budgetno: "",
  orderdate: "",
  expiryDate: "",
  // qtypriceordered: "",
  concentration: "",
  // priority: "",
  remarks: "",
  // received: "",
  groupName: "",
};

const initialFineChemicalData = {
  productname: "",
  companyName: "",
  quantity: "",
  budgetno: "",
  orderdate: "",
  concentration: "",
  remark: "",
  catalogue: "",
  expiryDate: "",
  companyInternalNo: "",
  sapMaterialNo: "",
  weightvolsubqty: "",
  orderedby: "",
  price: "",
  casnumber: "",
  hazardousSubstance: "",
  cmrSubstance: "",
  skinResorptive: "",
  ghsSymbols: [],
  ghsSignalWord: [],
  hPhrases: "",
  pPhrases: "",
  substitutionCheck: "",
  substitutionOption: "",
  storageLocation: "",
  groupName: ""
};

const Orders = () => {
  const userRole = JSON.parse(localStorage.getItem('user') || '');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isModalGIOpen, setIsModalGIOpen] = useState(false);
  const [isModalFCOpen, setIsModalFCOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [existingAttachmentName, setExistingAttachmentName] = useState<string | null>(null);
  const [isOrderLocked, setIsOrderLocked] = useState(false);
  const [data, setData] = useState<OrderData | null>(null);
  const [origalData, setOrigalData] = useState<OrderData | null>(null);
  // Always-current mirror of origalData. The table's row click handlers are built
  // inside fetchData/fetchPodeptData and close over the origalData value from that
  // render; after a save + refetch they would otherwise read a STALE snapshot and
  // show old field values (e.g. PD notes / SAP material no) in the order modal.
  // Reading this ref in openOrderDetails guarantees the latest fetched data.
  const origalDataRef = useRef<OrderData | null>(null);
  useEffect(() => { origalDataRef.current = origalData; }, [origalData]);
  const [dateRange, setDateRange] = useState<DateRange>({ fromDate: "", toDate: "" });
  const [exporting, setExporting] = useState(false);
  console.log("Orders - origalData state:", origalData);
  const dispatch = useAppDispatch();
  const { loading, error } = useAppSelector((state: any) => state.dashboard);
  // const [order, setOrder] = useState<any>(null);
  const [budget, setBudget] = useState<string[]>([]);
  const [groupOptions, setGroupOptions] = useState<string[]>([]);
  const [companies, setCompanies] = useState<Array<{ id: number; companyNo: string; companyName: string }>>([]);
  const [companyOptions, setCompanyOptions] = useState<Array<{ label: string; key: string }>>([]);
  const [storageLocationOptions, setStorageLocationOptions] = useState<string[]>([]);
  const [hPhraseOptions, setHPhraseOptions] = useState<{ label: string; key: string }[]>([]);
  const [pPhraseOptions, setPPhraseOptions] = useState<{ label: string; key: string }[]>([]);
  const [rejectModal, setRejectModal] = useState<{ open: boolean; order: Order | null }>({ open: false, order: null });
  const [rejectReason, setRejectReason] = useState("");
  const [deliveryModal, setDeliveryModal] = useState<{ open: boolean; order: Order | null }>({ open: false, order: null });
  // const [deliveryForm, setDeliveryForm] = useState({ storageLocation: "", orderType: "bulk", barcodeInfo: "" });
  const [deliveryForm, setDeliveryForm] = useState<{ storageLocation: string; expiryDate: string; orderType: string; barcodes: string[] }>({ storageLocation: "", expiryDate: "", orderType: "bulk", barcodes: [] });
  const [generalDeliveryModal, setGeneralDeliveryModal] = useState<{ open: boolean; order: Order | null }>({ open: false, order: null });
  const [generalDeliveryTextField, setGeneralDeliveryTextField] = useState("");
  const [generalDeliveryExpiryDate, setGeneralDeliveryExpiryDate] = useState("");
  const [, setGeneralDeliveryBarcodes] = useState<string[]>([]);
  const [orderedModal, setOrderedModal] = useState<{ open: boolean; order: Order | null }>({ open: false, order: null });
  const [sapOrderNumber, setSapOrderNumber] = useState("");

  const [viewOrderModal, setViewOrderModal] = useState<{ open: boolean; order: any | null }>({ open: false, order: null });
  const [pdEditForm, setPdEditForm] = useState({ sapmaterialno: "", pdMessage: "" });

  console.log("groupOptions:", groupOptions);

  console.log("selectedOrder:", selectedOrder);
  const fetchData = async (range: DateRange = dateRange, budgetList: any[] = budget) => {
    try {
      const result = await dispatch(fetchOrders({ fromDate: range.fromDate, toDate: range.toDate })).unwrap();
      const normalizedData = normalizeKeysAndCleanData(result.data);

      console.log("Normalized Data:", normalizedData);

      if (result) {
        const updatedColumns = enhanceColumns(normalizedData.columns || [], userRole);

        // Approval flow: Scientist → labMgmt (1st approver) → groupleader (2nd approver) → PO
        let filteredList = (normalizedData.list || []) as any[];
        const role = userRole?.role?.toLowerCase();

        // labMgmt sees all non-delivered orders:
        //   pending (labApproved=false)  
        //   pending (labApproved=true)   
        //   ordered (both approved)      
        //   rejected                     
        // if (role === "labmgmt") {
        // filteredList = filteredList.filter((item: any) =>
        // item.status?.toLowerCase() !== "delivered"
        //);
        //}

        // groupleader sees lab-approved orders for their group (for approval action)
        // AND their own newly placed orders (labApproved may still be false/null)
        if (role === "groupleader") {
          filteredList = filteredList.filter((item: any) =>
            ((item.labApproved === true || item.labapproved === true) &&
              item.groupName === userRole.groupName || !item.groupName) ||
            item.createdBy === userRole.name ||
            budgetList.some(
              (b: any) =>
                b?.label?.toLowerCase().startsWith(`${userRole.groupName?.toLowerCase()}-`) &&
                String(b.key).trim() === String(item.budgetno).trim()
            )
          );
        }

        const updatedList = enhanceList(filteredList, userRole, budgetList);

        setOrigalData(normalizedData); // store raw cleaned data
        setData({ ...result, columns: updatedColumns, list: updatedList });
      }
    } catch (err) {
      console.error("Error fetching :", err);
    }
  };


  const fetchPodeptData = async () => {
    try {
      const result = await dispatch(fetchOrdersOD(userRole)).unwrap();
      const normalizedData = normalizeKeysAndCleanData(result.data);
      console.log("Normalized Data:", normalizedData);

      if (result) {
        // PO dept sees fully approved orders; rejected ones stay visible so nothing "disappears"
        const role = userRole?.role?.toLowerCase();
        let filteredList = (normalizedData.list || []) as any[];
        if (role === "podept" || role === "purchase department") {
          filteredList = filteredList.filter(
            (item: any) =>
              (item.adminApproved === true && item.labApproved === true) ||
              item.status?.toLowerCase() === "rejected"
          );
          filteredList.sort((a, b) => {
            const aIsDisabled = ["ordered", "delivered"].includes(a.status?.toLowerCase() || "");
            const bIsDisabled = ["ordered", "delivered"].includes(b.status?.toLowerCase() || "");

            if (aIsDisabled === bIsDisabled) return 0; // Keep original order if both are the same
            return aIsDisabled ? 1 : -1; // Push disabled rows to the bottom
          });
        }

        const updatedColumns = enhanceColumns(normalizedData.columns || [], userRole);
        const updatedList = enhanceList(filteredList, userRole);

        setOrigalData(normalizedData); // keep unfiltered for reference if needed
        setData({ ...result, columns: updatedColumns, list: updatedList });
      }
    } catch (err) {
      console.error("Error fetching orders:", err);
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
          groupName: item.groupName,
        }));

      setBudget(formattedOptions);
      console.log("fetch budget:", formattedOptions);
      return formattedOptions;
    } catch (error) {
      console.error("Failed to fetch budget:", error);
      setBudget(["Budget"]);
      return [];
    }
  };
  // ✅ Fetch group names
  const fetchGroupNames = async () => {
    try {
      const result = await dispatch(getGroupNames()).unwrap();
      if (result.length > 0) {
        const groupNames = result.map((groupNames: any) => groupNames.groupName);

        console.log("Fetched group names:", groupNames);
        setGroupOptions(groupNames);
      }
    } catch (error) {
      console.error("Failed to fetch group names:", error);
    }
  };

  // ✅ Fetch companies for dropdown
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

  // ✅ Fetch storage locations for dropdown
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
      setHPhraseOptions([{ label: "None", key: "None" }, ...result.map((p: any) => ({ label: `${p.phraseCode} - ${p.phraseDescription}`, key: p.phraseCode }))]);
    } catch (error) {
      console.error("Failed to fetch H phrases:", error);
    }
  };

  const fetchPPhrases = async () => {
    try {
      const result = await dispatch(getPPhrases()).unwrap();
      setPPhraseOptions([{ label: "None", key: "None" }, ...result.map((p: any) => ({ label: `${p.phraseCode} - ${p.phraseDescription}`, key: p.phraseCode }))]);
    } catch (error) {
      console.error("Failed to fetch P phrases:", error);
    }
  };

  // Fetch orders
  useEffect(() => {
    const init = async () => {
      const loadedBudgets = await fetchBudget();
      if (userRole.role === "podept" || userRole.role === 'purchase department') {
        fetchPodeptData();
      } else {
        fetchData(dateRange, loadedBudgets);
      }
    };
    init();
    fetchBudget();
    fetchGroupNames();
    fetchCompanies();
    fetchStorageLocations();
    fetchHPhrases();
    fetchPPhrases();
  }, [dispatch]);

  const normalizeKeysAndCleanData = (data: any) => {
    const { list, columns, pagination } = data;

    // Define spelling corrections
    const spellingCorrections: Record<string, string> = {
      recieved: "received",
      catalogue: "catalogue",
      companyinternalno: "companyinternalno",
      companyInternalNo: "companyinternalno",
      sapmaterialno: "sapmaterialno",
      sapMaterialNo: "sapmaterialno",
      sapOrderNumber: "sapOrderNumber",
      sapordernumber: "sapOrderNumber",
      remark: "remarks",
      labapproved: "labApproved",      // preserve camelCase
      adminapproved: "adminApproved",  // preserve camelCase
      orderedBy: "orderedby",          // backend column key is camelCase but row data is lowercase
      weightVolSubQty: "weightvolsubqty", // backend column key is camelCase but row data is lowercase
      budgetNo: "budgetno",            // OrderVO has both budgetno and budgetNo; merge into one
      orderdate: "orderdate",
      orderDate: "orderdate",
    };

    // Define ONLY the columns to show (whitelist) with display labels
    const allowedColumns: { key: string; label: string; sortable?: boolean }[] = [
      { key: "productName", label: "Product Name", sortable: true },
      { key: "companyName", label: "Company", sortable: true },
      { key: "catalogue", label: "Article Number", sortable: false },
      { key: "quantity", label: "Quantity", sortable: true },
      { key: "weightvolsubqty", label: "Qty / Packaging Unit", sortable: false },
      { key: "price", label: "Price", sortable: true },
      { key: "budgetno", label: "Budget Number", sortable: false },
      { key: "orderedby", label: "Ordered By", sortable: false },
      { key: "orderdate", label: "Order Date", sortable: true },
      { key: "status", label: "Order Status", sortable: true },
    ];

    // Create a mapping of lowercase column keys to their actual keys (after spelling corrections)
    const keyMapping: Record<string, string> = {};
    columns.forEach((column: any) => {
      const correctedKey = spellingCorrections[column.key] || column.key;
      keyMapping[column.key.toLowerCase()] = correctedKey;
    });

    // Keep all list data (we need hidden fields like orderId, labApproved etc. for logic)
    const normalizedList = list.map((item: any) => {
      const normalizedItem: any = {};
      Object.keys(item).forEach((key) => {
        const normalizedKey = keyMapping[key.toLowerCase()] || spellingCorrections[key] || key;
        const value = item[key];
        // Two backend keys can map to the same normalized key (e.g. budgetno + budgetNo);
        // never let a null/empty duplicate wipe out a real value
        if (normalizedItem[normalizedKey] == null || normalizedItem[normalizedKey] === "") {
          normalizedItem[normalizedKey] = value;
        } else if (value != null && value !== "") {
          normalizedItem[normalizedKey] = value;
        }
      });
      return normalizedItem;
    });

    // Build columns from whitelist only, preserving order
    const seenKeys = new Set();
    const normalizedColumns = allowedColumns
      .map((allowed) => {
        const backendCol = columns.find((c: any) =>
          (spellingCorrections[c.key] || c.key) === allowed.key
        );
        return {
          ...(backendCol || {}),
          key: allowed.key,
          label: allowed.label,
          sortable: allowed.sortable ?? false,
          filterable: true,
        };
      })
      .filter((column: any) => {
        if (seenKeys.has(column.key)) return false;
        seenKeys.add(column.key);
        return true;
      });

    return { list: normalizedList, columns: normalizedColumns, pagination };
  };


  // Process columns to add dynamic onClick functionality
  const enhanceColumns = (columns: OrderColumn[], userRole: any) => {
    const role = userRole?.role?.toLowerCase();

    let updatedColumns = columns.map((column) => ({
      ...column,
      isDate: ["approvalStatusDate", "createdat", "updatedat"].includes(
        column.key?.toLowerCase()
      ),
      hidden: column.key.includes("orderId") ? true : false,
      onClick:
        column.key === "attachment"
          ? (row: Order) => addAttachment(row)
          : column.key === "productName"
            ? (row: Order) => openOrderDetails(row)
            : column.onClick,
    }));

    // ✅ Add Inventory Type column
    if (!updatedColumns.some((col) => col.key === "inventoryType")) {
      updatedColumns.push({ key: "inventoryType", label: "Inventory Type", sortable: false, isDate: false, hidden: false, onClick: undefined });
    }

    // ✅ Add LM Approved column
    if (!updatedColumns.some((col) => col.key === "labApproved")) {
      updatedColumns.push({ key: "labApproved", label: "LM Approval", sortable: false, isDate: false, hidden: false, onClick: undefined });
    }

    // ✅ Add GL Approved column
    if (!updatedColumns.some((col) => col.key === "adminApproved")) {
      updatedColumns.push({ key: "adminApproved", label: "GL Approval", sortable: false, isDate: false, hidden: false, onClick: undefined });
    }

    // ✅ Role-based action column
    if (["admin", "labmgmt", "podept", "purchase department", "groupleader"].includes(role)) {
      updatedColumns.push({
        key: "request",
        label: role === "podept" || role === "purchase department"
          ? "Order Management"
          : "Permission",
        sortable: false,
        isDate: false,
        hidden: false,
        onClick: undefined
      });
    }

    return updatedColumns;
  };

  const isFineChemical = (order: any) => {
    const raw = typeof order?.inventoryType === "string"
      ? order.inventoryType
      : (order?._inventoryTypeRaw || "");
    return raw.toLowerCase() === "finechemicalinventory";
  };

  const formatToDDMMYY = (dateVal: any) => {
    if (!dateVal) return "N/A";
    const date = new Date(dateVal);
    if (isNaN(date.getTime())) return String(dateVal);

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = String(date.getFullYear()).slice(-2);
    return `${day}/${month}/${year}`;
  };

  // ✅ Modify `enhanceList` function to use `formatDate`
  const enhanceList = (list: Order[], userRole: any, budgetList: any[] = budget) => {
    const role = userRole?.role?.toLowerCase();

    return list.map((item) => {
      let requestButtons = null;
      if (role === "podept" || role === "purchase department") {
        const alreadyOrdered = ["ordered", "delivered"].includes(item.status?.toLowerCase() || "");
        requestButtons = (
          <>
            <button
              className="btn-color upload-wrapper btn btn-primary"
              onClick={() => { setOrderedModal({ open: true, order: item }); setSapOrderNumber(""); }}
              //onClick={() => handleOrder(item, "Ordered")}
              disabled={alreadyOrdered}
              title={alreadyOrdered ? "Already ordered" : undefined}
            >
              Ordered
            </button>
          </>
        );
      }

      if (role === "labmgmt") {
        const labPending = item.status?.toLowerCase() === "pending" && !item.labApproved;
        requestButtons = (
          <>
            {item.status?.toLowerCase() === "ordered" && !!item.labApproved && !!item.adminApproved && (
              isFineChemical(item) ? (
                <button
                  className="btn-color upload-wrapper btn btn-danger"
                  //onClick={() => { setDeliveryModal({ open: true, order: item }); setDeliveryForm({ storageLocation: item.storageLocation || "", orderType: "bulk", barcodeInfo: "" }); }}
                  onClick={() => {
                    const qty = Number(item.quantity) || 1; // Fallback to 1 if quantity is invalid
                    setDeliveryModal({ open: true, order: item });
                    setDeliveryForm({
                      storageLocation: item.storageLocation || "",
                      expiryDate: item.expiryDate || "",
                      orderType: "bulk",
                      barcodes: Array(qty).fill("") // Initialize array based on quantity
                    });
                  }}

                >
                  Delivered
                </button>
              ) : (
                <button
                  className="btn-color upload-wrapper btn btn-danger"
                  onClick={() => {
                    setGeneralDeliveryModal({ open: true, order: item });
                    setGeneralDeliveryTextField("");
                    setGeneralDeliveryExpiryDate("");
                  }}
                >
                  Delivered
                </button>
              )
            )}
            {labPending && (
              <button
                className="btn-color upload-wrapper btn btn-primary"
                onClick={() => handleApproval(item, true)}
              >
                Approve
              </button>
            )}
            {labPending && (
              <button
                className="btn-color upload-wrapper btn btn-danger"
                onClick={() => { setRejectModal({ open: true, order: item }); setRejectReason(""); }}
              >
                Reject
              </button>
            )}
          </>
        );
      }

      if (role === "admin" || role === "groupleader") {
        const usesGroupBudget = budgetList.some(
          (b: any) =>
            b?.label?.toLowerCase().startsWith(`${userRole.groupName?.toLowerCase()}-`) &&
            String(b.key).trim() === String(item.budgetno).trim()
        );
        const canAct = (role === "admin" || item.groupName === userRole.groupName || usesGroupBudget) && !!item.labApproved;
        // adminApproved defaults to false at creation and STAYS false for both
        // "pending GL decision" and "GL rejected" - it's never actually null,
        // so it can't distinguish those two states. Only the status string
        // reliably signals an actual GL rejection. Also checking string/number
        // forms of true since this API has been seen returning adminApproved
        // as "true"/1 in some paths, not just boolean true (cast to any since
        // the declared type is boolean but the runtime value isn't always).
        const adminApprovedRaw = item.adminApproved as any;
        const adminDecisionMade =
          adminApprovedRaw === true ||
          adminApprovedRaw === "true" ||
          adminApprovedRaw === 1 ||
          item.status?.toLowerCase() === "rejected";

        requestButtons = canAct ? (
          <>
            <button
              className="btn-color upload-wrapper btn btn-primary"
              onClick={() => handleApproval(item, true)}
              disabled={adminDecisionMade}
            >
              Approve
            </button>
            <button
              className="btn-color upload-wrapper btn btn-danger"
              onClick={() => { setRejectModal({ open: true, order: item }); setRejectReason(""); }}
              disabled={adminDecisionMade}
            >
              Reject
            </button>
          </>
        ) : null;
      }

      const isApprovedVal = (v: any) => v === true || v === "true" || v === 1;
      const isRejectedStatus = item.status?.toLowerCase() === "rejected";

      // LM column: green if LM approved, red if LM rejected, else empty (pending)
      const renderLmApprovalIcon = () => {
        if (isApprovedVal(item.labApproved)) return <i className="fa fa-check-circle text-success"></i>;
        if (isRejectedStatus) return <i className="fa fa-times-circle text-danger"></i>; // LM rejected
        return "";
      };
      // GL column: green if GL approved, red ONLY when GL itself rejected (i.e. LM had approved first);
      // empty when LM rejected (GL never acted) or still pending
      const renderGlApprovalIcon = () => {
        if (isApprovedVal(item.adminApproved)) return <i className="fa fa-check-circle text-success"></i>;
        if (isApprovedVal(item.labApproved) && isRejectedStatus) return <i className="fa fa-times-circle text-danger"></i>; // GL rejected
        return "";
      };

      return {
        ...item,
        _labApprovedRaw: item.labApproved === true,
        fileName: item.fileName ? item.fileName : <i className="fa fa-paperclip"></i>,
        orderedby: item.orderedby || item.createdBy || item.addedby || "",
        orderdate: formatToDDMMYY(item.orderdate),
        adminApproved: renderGlApprovalIcon(),
        labApproved: renderLmApprovalIcon(),
        _inventoryTypeRaw: typeof item.inventoryType === "string" ? item.inventoryType : "",
        inventoryType:
          item.inventoryType === "generalInventory"
            ? <i className="fa fa-flask text-primary"></i>
            : <i className="fa fa-flask text-warning"></i>,
        request: requestButtons,
      };
    });
  };

  // Handlers
  const addAttachment = async (row: Order) => {
    const fileUrl = await dispatch(downloadPDF(row.orderId)).unwrap();
    console.log("File URL:", fileUrl);

    // Open file in a new tab
    window.open(fileUrl, "_blank");

    alert(`File downloaded successfully!`);

    if (userRole.role === "podept" || userRole.role === 'purchase department') {
      fetchPodeptData(); // Fetch orders only if the user is an Admin
    } else {
      fetchData();
    }
  };

  const openOrderDetails = (row: any) => {
    const role = userRole?.role?.toLowerCase();

    // 1. Get raw unenhanced order data.
    // Read from the ref (not the closed-over origalData state) so a click after a
    // save+refetch sees the LATEST fetched values, not the stale render snapshot.
    const latestOrigalData = origalDataRef.current || origalData;
    const rawRow = latestOrigalData?.list?.find((o: any) => o.orderId === row.orderId) || row;
    const statusLower = rawRow.status?.toLowerCase() || "";

    // 2. Explicitly check if the order has been REJECTED
    const isFulfilledOrRejected =
      statusLower === "rejected" ||
      statusLower === "ordered" ||
      statusLower === "delivered" ||
      statusLower === "approved" ||
      (rawRow.rejectReason && rawRow.rejectReason.trim() !== "");

    // Approval flags can come back as boolean true, string "true", or number 1
    // depending on the API path/refresh that populated them — normalize once
    // here so every role branch treats them the same way.
    const isApprovedTruthy = (value: any) =>
      value === true || value === "true" || value === 1;

    const labApproved = isApprovedTruthy(rawRow.labApproved) || isApprovedTruthy(row._labApprovedRaw);
    const adminApproved = isApprovedTruthy(rawRow.adminApproved) || isApprovedTruthy(rawRow.approved);

    // 3. Explicitly check if the order has been APPROVED based on role
    let isDecisionMade = isFulfilledOrRejected;
    if (role === "groupleader" || role === "admin") {
      // For Group Leader: Read-only if adminApproved is explicitly true (Approved) or false (Rejected)
      // Editable ONLY when adminApproved is null/undefined
      if (adminApproved) {
        isDecisionMade = true;
      }
      //} else if (role === "labmgmt") {
      // For Lab Management: Read-only if labApproved is explicitly true or false
      //if (labApproved) {
      //isDecisionMade = true;
      //}
    } else {
      // Scientist and all other roles: Read-only once EITHER approval step has happened,
      // and permanently read-only from then on regardless of what GL does afterward.
      if (labApproved || adminApproved) {
        isDecisionMade = true;
      }
    }

    if (isDecisionMade) {
      // Read-only modal AFTER Approval or Rejection
      const mergedRow = {
        ...rawRow,
        _inventoryTypeRaw: row._inventoryTypeRaw || rawRow.inventoryType || "",
      };
      setViewOrderModal({ open: true, order: mergedRow });
      if (role === "podept" || role === "purchase department") {
        setPdEditForm({
          sapmaterialno: mergedRow.sapmaterialno || mergedRow.sapMaterialNo || "",
          pdMessage: mergedRow.pdMessage || ""
        });
      }
    } else {
      // Editable form modal BEFORE Approval or Rejection
      const existingFile =
        (typeof rawRow.safetydatasheet === "string" && rawRow.safetydatasheet) ? rawRow.safetydatasheet :
          (typeof rawRow.attachment === "string" && rawRow.attachment) ? rawRow.attachment :
            (typeof rawRow.fileName === "string" && rawRow.fileName) ? rawRow.fileName :
              null;

      setSelectedOrder(mapFormDataToOrder(rawRow, userRole));
      setExistingAttachmentName(existingFile);
      setIsOrderLocked(false); // Enables editable form controls
      setIsModalOpen(true);
    }
  };


  // 🟢 Approve/Reject Order
  const handleApproval = async (order: Order, isApproved: boolean) => {
    try {
      const normalizedRole = userRole.role?.toLowerCase();
      if (normalizedRole !== "admin" && normalizedRole !== "groupleader" && normalizedRole !== "labmgmt") {
        throw new Error("Unauthorized role");
      }

      if (normalizedRole === "labmgmt" && !isApproved) {
        await dispatch(
          rejectlabMgmt({ id: order.orderId, rejectReason: rejectReason || "" })
        ).unwrap();
      } else if (normalizedRole === "labmgmt") {
        await dispatch(approvelabMgmt(order.orderId)).unwrap();
      } else if (isApproved) {
        await dispatch(approveAdmin(order.orderId)).unwrap();
      } else {
        await dispatch(rejectAdmin({ id: order.orderId, rejectReason: rejectReason || "" })).unwrap();
      }

      alert(`Order ${isApproved ? "Approved" : "Rejected"} successfully!`);

      if (userRole.role === "podept" || userRole.role === 'purchase department') {
        fetchPodeptData(); // Fetch orders only if the user is from PO Dept
      } else {
        fetchData();
      }
    } catch (error) {
      console.error(`Error ${isApproved ? "approving" : "rejecting"} order:`, error);
      alert(`Failed to ${isApproved ? "approve" : "reject"} order. Please try again.`);
    }
  };


  // 🟢 Ordered/Delivered Status Order
  const handleOrder = async (order: Order, status: string, extra?: { storageLocation?: string; orderType?: string; barcodeInfo?: string; sapOrderNumber?: string; expiryDate?: string }) => {
    try {
      const user = { email: userRole.email, name: userRole.name, role: userRole.role, groupName: userRole.groupName };
      const apiName = (status === "Ordered") ? orderedPOD : deliveredPOD;
      const payload = status === "Ordered"
        ? { id: order.orderId, user, ...(extra?.sapOrderNumber && { sapOrderNumber: extra.sapOrderNumber }) }
        : {
          id: order.orderId, user,
          ...(extra?.orderType && { orderType: extra?.orderType }),
          ...(extra?.barcodeInfo && { barcodeInfo: extra?.barcodeInfo }),
          ...(extra?.storageLocation && { storageLocation: extra?.storageLocation }),
          ...(extra?.expiryDate && { expiryDate: extra?.expiryDate })
        };
      await dispatch(apiName(payload)).unwrap();
      alert(`Order ${status} successfully!`);

      if (userRole.role === "podept" || userRole.role === 'purchase department') {
        fetchPodeptData(); // Fetch orders only if the user is an Admin
      } else {
        fetchData();
      }

    } catch (error) {
      console.error(`Error updating order status to ${status}:`, error);
      alert(`Failed to update order status to ${status}. Please try again.`);
    }
  };

  const mapFormDataToOrder = (
    formData: Record<string, any>,
    userRole: { name: string; groupName: string; role?: string }
  ): Order => {
    const formatToISOWithOffset = (date: any): string => {
      if (!date) return "";
      const parsedDate = new Date(date);
      if (isNaN(parsedDate.getTime())) return "";
      return parsedDate.toISOString().split("T")[0]; // ✅ Standardize to YYYY-MM-DD
    };

    const normalizeString = (value: any, key?: string): string => {
      // ✅ Handle undefined/null
      if (value == null) return "";

      // ✅ Special case: inventoryType might come as a React element (icon)
      if (key === "inventoryType" && value?.props?.className) {
        const className = value.props.className;

        if (className.includes("text-primary")) return "generalInventory";
        if (className.includes("text-warning")) return "fineChemicalInventory";
      }

      // ✅ Convert non-string values safely
      if (typeof value !== "string") return String(value).trim();

      return value.trim();
    };

    const normalizePhrases = (value: any): string => {
      if (Array.isArray(value)) {
        return value.join(", "); // Converts ["H200", "H310"] into "H200, H310"
      }
      return normalizeString(value);
    };

    const normalizeApproveBool = (value: any, key?: string): boolean | null => {
      // ✅ Handle undefined/null
      if (value == null) return false;

      // ✅ Handle React element (e.g., icon representing approval)
      if ((key === "adminApproved" || key === "labApproved") && value?.props?.className) {
        const className = value.props.className;
        if (className.includes("text-success")) return true;
        if (className.includes("text-danger")) return false;
        return null;
      }

      // ✅ Convert to boolean from common truthy/falsey string or number values
      //if (typeof value === "boolean") return value;
      //if (typeof value === "number") return value === 1;
      if (value === true || value === "true" || value === 1) return true;
      if (value === false || value === "false" || value === 0) return false;

      return null;
      //if (typeof value === "string") {
      //const val = value.trim().toLowerCase();
      //return ["true", "yes", "1", "approved"].includes(val);
      //}

      // ✅ Fallback for unexpected types
      return null;
    };

    const normalizeArray = (value: any) =>
      Array.isArray(value) ? value : value ? [value] : [];
    // const normalizeBool = (value: any) => value === true || value === "true";

    const baseOrder: any = {
      orderId: formData.orderId || 0,
      productId: formData.productId || 0,
      productName: formData.productName || formData.productname || "",
      catalogue: formData.catalogue || "",
      companyName: formData.companyName || formData.companyname || "",
      quantity: formData.quantity || 0,
      budgetno: formData.budgetno,
      price: formData.price || 0,
      // Removed 'role' property as it does not exist in 'Order' type
      safetydatasheet: formData.safetydatasheet || null,
      expiryDate:
        formatToISOWithOffset(formData.expiryDate) ||
        formatToISOWithOffset(formData.expirydate),
      companyinternalno:
        formData.companyinternalno || formData.companyInternalNo || "",
      sapmaterialno: formData.sapmaterialno || formData.sapMaterialNo || "",
      weightvolsubqty: formData.weightvolsubqty || "",
      orderdate:
        formatToISOWithOffset(formData.orderdate) ||
        formatToISOWithOffset(formData.orderDate),
      orderedby: formData.orderedby || userRole?.name || "",
      concentration: normalizeString(formData.concentration),
      remarks: normalizeString(formData.remarks || formData.remark),
      casNumber: normalizeString(formData.casNumber || formData.casnumber),
      hazardousSubstance: normalizeString(formData.hazardousSubstance),
      cmrSubstance: normalizeString(formData.cmrSubstance),
      skinResorptive: normalizeString(formData.skinResorptive),
      inventoryType: normalizeString(formData.inventoryType, "inventoryType"),
      ghsSymbols: normalizeArray(formData.ghsSymbols),
      ghsCheckbox: normalizeString(formData.ghsCheckbox),
      ghsSignalWord: normalizeArray(formData.ghsSignalWord || formData.ghssignalword),
      hPhrases: normalizePhrases(formData.hPhrases || formData.gethPhrases),
      pPhrases: normalizePhrases(formData.pPhrases || formData.getpPhrases),
      substitutionCheck: normalizeString(formData.substitutionCheck),
      substitutionOption: normalizeString(formData.substitutionOption),
      storageLocation: normalizeString(formData.storageLocation),
      // Chemical Risk Assessment (fine chemical) — carry through edits so they are
      // shown in the Update form and not wiped when the order is modified.
      applicationOfHazardousSubstance: normalizeString(formData.applicationOfHazardousSubstance),
      concentrationWorkingVolume: normalizeString(formData.concentrationWorkingVolume),
      labNoWorkingWithChemical: normalizeString(formData.labNoWorkingWithChemical),
      numberOfEmployees: normalizeString(formData.numberOfEmployees),
      handlingDurationGreater15Min: normalizeString(formData.handlingDurationGreater15Min),
      hazardousDueToSkinContact: normalizeString(formData.hazardousDueToSkinContact),
      adminApproved: normalizeApproveBool(formData.adminApproved, "adminApproved"),
      labApproved: normalizeApproveBool(formData.labApproved, "labApproved"),
      adminApprovalStatusDate: formatToISOWithOffset(formData.adminApprovalStatusDate),
      labApprovalStatusDate: formatToISOWithOffset(formData.labApprovalStatusDate),
      adminName: normalizeString(formData.adminName),
      userName: userRole?.name || "",
      status: normalizeString(formData.status || "Pending"),
      pdMessage: normalizeString(formData.pdMessage),
      attachment: null,
      fileContent: [],
      createdAt: formatToISOWithOffset(formData.createdAt),
      updatedAt: formatToISOWithOffset(formData.updatedAt),
      createdBy: normalizeString(formData.createdBy),
      updatedBy: userRole?.name || "",
      groupName: formData.groupName !== "" ? formData.groupName : userRole?.groupName,
    };

    return baseOrder;
  };


  // 🟢 Edit Order (Submit Form)
  const handleOrderSubmit = async (formData: Record<string, any>) => {
    try {
      const { request, ...rawFormData } = formData;

      // Normalize inventoryType React element → string
      if (rawFormData.inventoryType && typeof rawFormData.inventoryType !== "string") {
        const className = rawFormData.inventoryType?.props?.className;
        if (className === "fa fa-flask text-primary") rawFormData.inventoryType = "generalInventory";
        else if (className === "fa fa-flask text-warning") rawFormData.inventoryType = "fineChemicalInventory";
        else rawFormData.inventoryType = "generalInventory";
      }

      // Extract new file if user selected one (ReusableForm stores File[])
      const rawAttachment = rawFormData.attachment;
      const newFile: File | null =
        Array.isArray(rawAttachment) && rawAttachment.length > 0 ? rawAttachment[0] :
          rawAttachment instanceof File ? rawAttachment : null;
      delete rawFormData.attachment;

      const mappedFormData: any = mapFormDataToOrder(rawFormData, userRole);
      //if (userRole.role === "podept" || userRole.role === "purchase department" || userRole.role === "labMgmt") {
      if (userRole.role === "podept" || userRole.role === "purchase department") {
        mappedFormData.groupName = formData.groupName;
      }

      // If a new file was selected, convert to base64 and include in JSON payload
      // Otherwise preserve the existing filename (stored in existingAttachmentName state)
      if (newFile) {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve((reader.result as string).split(",")[1]);
          reader.onerror = reject;
          reader.readAsDataURL(newFile);
        });
        mappedFormData.safetydatasheet = newFile.name;
        mappedFormData.fileContent = base64;
      } else if (existingAttachmentName) {
        mappedFormData.safetydatasheet = existingAttachmentName;
      }

      if (mappedFormData.inventoryType === "fineChemicalInventory") {
        await dispatch(editFineChemicalOrder(mappedFormData as Order)).unwrap();
      } else {
        await dispatch(editOrder(mappedFormData as Order)).unwrap();
      }

      alert("Order updated successfully!");
      setIsModalOpen(false);
      setExistingAttachmentName(null);

      if (userRole.role === "podept" || userRole.role === "purchase department") {
        fetchPodeptData();
      } else {
        fetchData();
      }
    } catch (error) {
      console.error("Error updating order:", error);
      alert("Failed to update order. Please try again.");
    }
  };

  const handlePdSave = async () => {
    if (!viewOrderModal.order) return;
    try {
      const updatedOrderRaw = {
        ...viewOrderModal.order,
        sapmaterialno: pdEditForm.sapmaterialno,
        sapMaterialNo: pdEditForm.sapmaterialno,
        pdMessage: pdEditForm.pdMessage
      };

      const mappedFormData = mapFormDataToOrder(updatedOrderRaw, userRole);

      if (mappedFormData.inventoryType === "fineChemicalInventory") {
        await dispatch(editFineChemicalOrder(mappedFormData as Order)).unwrap();
      } else {
        await dispatch(editOrder(mappedFormData as Order)).unwrap();
      }

      alert("Purchase Department details updated successfully!");
      setViewOrderModal({ open: false, order: null });
      fetchPodeptData();
    } catch (error) {
      console.error("Error updating PD details:", error);
      alert("Failed to update details. Please try again.");
    }
  };

  const addGeneralInventory = () => {
    setSelectedOrder({ ...initialData, inventoryType: "generalInventory" });
    setIsModalGIOpen(true);
  };
  const addFineChemical = () => {
    setSelectedOrder({ ...initialData, inventoryType: "fineChemicalInventory" });
    setIsModalFCOpen(true);
  };

  // ✅ Handle adding a General Inventory order
  const handleAddGenerlaiInventory = async (formData: Record<string, any>) => {
    formData.addedby = userRole.name;       // ✅ Logged-in user name
    formData.groupName = userRole.groupName; // ✅ User’s group
    formData.role = userRole.role;

    const rawAttachmentGI = formData.attachment;
    const filesArrayGI: File[] = Array.isArray(rawAttachmentGI)
      ? rawAttachmentGI.filter((f: any) => f instanceof File)
      : rawAttachmentGI instanceof File ? [rawAttachmentGI] : [];
    delete formData.attachment;
    try {
      console.log("Adding General Inventory with data:", formData);

      const mappedOrder = {
        ...formData,
        //inventoryType: "generalInventory",
        //orderId: 0,
        approved: false,
        //adminApproved: null,
        //labApproved: null,
        approvalStatusDate: new Date().toISOString(),
        status: "Pending",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        orderedby: formData.orderedby || userRole.name,
        createdBy: userRole.name,
        updatedBy: userRole.name
      };
      // delete mappedOrder._removedFiles;
      const payload = new FormData();

      payload.append("order", JSON.stringify(mappedOrder));

      filesArrayGI.forEach((file) => {
        payload.append("files", file, file.name);
      });

      await dispatch(addOrder(payload)).unwrap();
      alert("General Inventory Order added successfully!");
      setIsModalGIOpen(false);
      fetchData();
    } catch (error) {
      console.error("Error adding general inventory order:", error);
      alert("Failed to add order. Please try again.");
    }
  };

  // ✅ Handle adding a Fine Chemical order
  const handleAddFinechemicalt = async (formData: Record<string, any>) => {
    const rawAttachmentFC = formData.attachment;
    const filesArrayFC: File[] = Array.isArray(rawAttachmentFC)
      ? rawAttachmentFC.filter((f: any) => f instanceof File)
      : rawAttachmentFC instanceof File ? [rawAttachmentFC] : [];
    delete formData.attachment;

    try {
      console.log("Adding Fine Chemical Order with data:", formData);

      const mappedOrder = {
        ...formData,
        // inventoryType: "fineChemicalInventory",
        // orderId: 0,
        approved: false,
        // adminApproved: false,
        // labApproved: false,
        approvalStatusDate: new Date().toISOString(),
        status: "Pending",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        groupName: userRole.groupName,
        orderedby: formData.orderedby || userRole.name,
        createdBy: userRole.name,
        updatedBy: userRole.name
      };

      const payload = new FormData();

      payload.append("order", JSON.stringify(mappedOrder));

      filesArrayFC.forEach((file) => {
        payload.append("files", file, file.name); // backend @RequestPart("files")
      });

      await dispatch(addFineChemicalOrder(payload)).unwrap();
      alert("Fine Chemical Order added successfully!");
      setIsModalFCOpen(false);
      fetchData();
    } catch (error) {
      console.error("Error adding fine chemical order:", error);
      alert("Failed to add order. Please try again.");
    }
  };

  // ✅ Auto-fill company internal number when company is selected
  const handleCompanyFieldChange = (id: string, value: any): Partial<Record<string, any>> | void => {
    if (id === "companyname" || id === "companyName") {
      const selected = companies.find((c) => c.companyName === value || c.companyNo === value || String(c.id) === String(value));
      if (selected) {
        return {
          companyinternalno: selected.companyNo,
          companyInternalNo: selected.companyNo,
        };
      }
    }
  };

  // Resolve a stored company value (which may be a company NUMBER on older/legacy
  // orders) back to the real company name using the loaded companies list.
  const resolveCompanyName = (raw: any): any => {
    if (raw == null || raw === "") return raw;
    const match = companies.find(
      (c: any) => String(c.companyNo) === String(raw) || c.companyName === raw
    );
    return match ? match.companyName : raw;
  };

  // Build the grid rows with the Company column always showing the name.
  const displayList = (data?.list || []).map((row: any) => ({
    ...row,
    companyName: resolveCompanyName(row.companyName ?? row.companyname),
  }));

  // Apply the chosen date range and re-fetch the orders from the server.
  const handleApplyDateRange = (range: DateRange) => {
    setDateRange(range);
    fetchData(range);
  };

  // Export the currently-visible orders (same date range + group scope) to Excel.
  const handleExportOrders = async () => {
    try {
      setExporting(true);
      const exportGroup =
        userRole?.role?.toLowerCase() === "groupleader" ? userRole?.groupName : "";
      const url = await dispatch(
        downloadAllOrders({
          groupName: exportGroup,
          fromDate: dateRange.fromDate,
          toDate: dateRange.toDate,
        })
      ).unwrap();
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "orders.xlsx");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Export failed:", e);
      alert("Failed to export orders.");
    } finally {
      setExporting(false);
    }
  };



  return (
    <>
      {error && <p>Error: {error}</p>}

      {!loading && data ? (
        <>
          <div className="title-header">
            <div className="btn-wrapper">
              <Button onClick={addGeneralInventory} className="btn-color"> Add Order General Inventory </Button>
              <Button onClick={addFineChemical} className="btn-color"> Add Order Fine Chemical Inventory </Button>
            </div>
            <div className="btn-wrapper" style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <DateRangeFilter onApply={handleApplyDateRange} />
              <Button onClick={handleExportOrders} className="btn-color" disabled={exporting}>
                {exporting ? "Exporting…" : "Export to Excel"}
              </Button>
            </div>
          </div>
          <div className={`dynamic-class ${userRole?.role === 'podept' ? 'podept' : ''}`}>
            <DynamicTable data={displayList} columns={data.columns} pagination={data.pagination || defaultPagination} />
          </div>
        </>
      ) : (
        <p>Loading...</p>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setExistingAttachmentName(null); setIsOrderLocked(false); }}
        title={`${isOrderLocked ? "View" : "Update"} ${isFineChemical(selectedOrder) ? "Fine Chemical" : "General Inventory"} Order`}
      >
        {/*{isOrderLocked && (
          <div style={{
            background: "#fff3cd",
            border: "1px solid #ffc107",
            borderRadius: "6px",
            padding: "10px 14px",
            marginBottom: "16px",
            color: "#856404",
            fontWeight: 500,
            fontSize: "0.9rem",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}>
            <i className="fa fa-lock" />
           this order has been locked for editing. You can view the details but cannot make changes.
          </div>
        )*/}
        <ReusableForm
          formConfig={
            isFineChemical(selectedOrder)
              ? UpdateOrderFormConfigFine(budget || [], companyOptions, storageLocationOptions, hPhraseOptions, pPhraseOptions)
              : UpdateOrderFormConfig(budget || [], companyOptions)
          }
          initialValues={selectedOrder || {}}
          onSubmit={handleOrderSubmit}
          onFieldChange={handleCompanyFieldChange}
          existingFileNames={existingAttachmentName ? { attachment: existingAttachmentName } : {}}
          disabled={isOrderLocked}
        />

        {/* Attachments — list/add/remove for existing orders.
            Editable for scientist / lab management / group leader before LM approval;
            download-only once approved (isOrderLocked) or for purchase department. */}
        {selectedOrder?.orderId ? (
          <div style={{ marginTop: 16, borderTop: "1px solid #eee", paddingTop: 12 }}>
            <label className="col-form-label label" style={{ fontWeight: 600 }}>
              <i className="fa fa-paperclip me-2" />Attachments
            </label>
            <AttachmentManager
              module="orders"
              id={selectedOrder.orderId}
              canEdit={
                !isOrderLocked &&
                ["scientist", "labmgmt", "groupleader", "admin"].includes(
                  userRole?.role?.toLowerCase()
                )
              }
              maxFiles={5}
            />
          </div>
        ) : null}
      </Modal>


      <Modal isOpen={isModalGIOpen} onClose={() => setIsModalGIOpen(false)} title={"Add General Inventory Order"}>
        <ReusableForm
          formConfig={addOrderFormConfig(budget || [], companyOptions)}
          initialValues={{ ...initialGeneralInventoryData, orderdate: new Date().toLocaleDateString('en-CA') }}
          onSubmit={handleAddGenerlaiInventory}
          onFieldChange={handleCompanyFieldChange}
        />
      </Modal>

      <Modal isOpen={isModalFCOpen} onClose={() => setIsModalFCOpen(false)} title="Add Fine-Chemicals Order">
        <ReusableForm
          formConfig={addOrderFineChemicalFormConfig(budget || [], companyOptions, storageLocationOptions, hPhraseOptions, pPhraseOptions)}
          initialValues={{ ...initialFineChemicalData, orderdate: new Date().toLocaleDateString('en-CA') }}
          onSubmit={handleAddFinechemicalt}
          onFieldChange={handleCompanyFieldChange}
        />
      </Modal>

      {/* Delivery Modal */}
      {deliveryModal.open && (
        <div className="reject-modal-overlay">
          <div className="reject-modal">
            <h5 className="reject-modal-title mb-4">
              <i className="fa fa-truck me-2 text-success" />
              Mark as Delivered
            </h5>
            <div className="rf-form row gy-3 align-items-start">

              <div className="col-12">
                <label className="col-form-label label">Storage Location <span className="text-danger">*</span></label>
                <select
                  className="form-control"
                  value={deliveryForm.storageLocation}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, storageLocation: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "8px", border: "1px solid #e0e6ef", fontSize: "14px" }}
                >
                  <option value="">-- Select Storage Location --</option>
                  {storageLocationOptions.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </div>
              <div className="col-12">
                <label className="col-form-label label">Expiry Date <span className="text-danger">*</span></label>
                <input
                  type="date"
                  className="form-control"
                  value={deliveryForm.expiryDate}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, expiryDate: e.target.value })}
                />
              </div>
              <div className="col-12">
                <label className="col-form-label label">Order Type <span className="text-danger">*</span></label>
                <div style={{ display: "flex", gap: 24, marginTop: 6 }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                    <input
                      type="radio"
                      name="orderType"
                      value="bulk"
                      checked={deliveryForm.orderType === "bulk"}
                      onChange={() => setDeliveryForm({
                        ...deliveryForm,
                        orderType: "bulk",
                        // Reset the values to empty strings instead of using barcodeInfo
                        barcodes: deliveryForm.barcodes.map(() => "")
                      })}
                    />
                    Bulk Order
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                    <input
                      type="radio"
                      name="orderType"
                      value="nonbulk"
                      checked={deliveryForm.orderType === "nonbulk"}
                      onChange={() => setDeliveryForm({ ...deliveryForm, orderType: "nonbulk" })}
                    />
                    Non-Bulk Order
                  </label>
                </div>
              </div>

              {deliveryForm.orderType === "nonbulk" && (
                <div className="col-12">
                  <label className="col-form-label label">Barcode Information <span className="text-danger">*</span></label>
                  <div style={{ maxHeight: "200px", overflowY: "auto", paddingRight: "8px" }}>
  {deliveryForm.barcodes.map((barcode, index) => (
    <div key={index}>
      <input
        type="text"
        className="form-control mb-2"
        placeholder={`Enter barcode for item ${index + 1}...`}
        value={barcode}
        style={{ width: "100%", padding: "8px 12px", borderRadius: "8px", border: "1px solid #e0e6ef", fontSize: "14px", marginBottom: "8px" }}
        onChange={(e) => {
          const newBarcodes = [...deliveryForm.barcodes];
          newBarcodes[index] = e.target.value;
          setDeliveryForm({ ...deliveryForm, barcodes: newBarcodes });
        }}
      />
      {barcode.trim() !== "" &&
        deliveryForm.barcodes.some(
          (b, i) => i !== index && b.trim().toLowerCase() === barcode.trim().toLowerCase()
        ) && (
          <small className="text-danger d-block mb-2">
            Duplicate barcode! This barcode has already been entered.
          </small>
        )}
    </div>
  ))}
</div>
</div>
)}
              <div className="col-12 rf-btn-area mt-3">

                <button
                  className="rf-btn-submit"
                  disabled={
                    deliveryForm.orderType === "nonbulk" &&
                    deliveryForm.barcodes.some((b) => !b.trim()) ||
                    !deliveryForm.expiryDate // Disable if any barcode is empty
                  }
                  onClick={async () => {
                    if (deliveryForm.orderType === "nonbulk") {
                      const trimmed = deliveryForm.barcodes.map((b) => b.trim().toLowerCase());
                      if (new Set(trimmed).size !== trimmed.length) {
                        alert("Duplicate barcode detected! Please enter a unique barcode for each item.");
                        return;
                      }
                    }
                    if (deliveryModal.order) {
                      await handleOrder(deliveryModal.order, "Delivered", {
                        storageLocation: deliveryForm.storageLocation,
                        expiryDate: deliveryForm.expiryDate,
                        orderType: deliveryForm.orderType,
                        // Assuming the backend expects a comma-separated string. 
                        // If it expects an array, just pass: barcodeInfo: deliveryForm.barcodes
                        barcodeInfo: deliveryForm.barcodes.join(","),
                      });
                      setDeliveryModal({ open: false, order: null });
                    }
                  }}
                >

                  <i className="fa fa-check me-2" />Submit
                </button>
                <button
                  className="rf-btn-reset"
                  onClick={() => setDeliveryModal({ open: false, order: null })}
                >
                  <i className="fa fa-times me-2" />Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Order Details Modal */}
      {viewOrderModal.open && viewOrderModal.order && (
        <div className="reject-modal-overlay">
          <div className="reject-modal">

            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
              <div>
                <span className="pd-breadcrumb">Order</span>
                <h2 className="pd-product-name">{viewOrderModal.order.productName}</h2>
              </div>
              <button type="button" style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "#aaa", lineHeight: 1 }}
                onClick={() => setViewOrderModal({ open: false, order: null })}>×</button>
            </div>

            {/* Lock banner for scientists viewing a lab-approved order 
            {userRole?.role?.toLowerCase() !== "labmgmt" && viewOrderModal.order.labApproved && (
              <div style={{ background: "#fff3cd", border: "1px solid #ffc107", borderRadius: "6px", padding: "10px 14px", marginBottom: "16px", color: "#856404", fontWeight: 500, fontSize: "0.9rem", display: "flex", alignItems: "center", gap: "8px" }}>
                <i className="fa fa-lock" />
                This order has been approved by Lab Management. You cannot make any changes.
              </div>
            )}*}

            {/* Cards — 3-column grid */}
            <div className="pd-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>

              {/* Product Info */}
              <div className="pd-card">
                <div className="pd-card-header"><i className="fa fa-flask pd-card-icon" /><span>Product Info</span></div>
                <div className="pd-fields">
                  {[
                    { label: "Company", value: resolveCompanyName(viewOrderModal.order.companyName || viewOrderModal.order.companyname) },
                    { label: "Catalogue No", value: viewOrderModal.order.catalogue },
                    { label: "Quantity", value: viewOrderModal.order.quantity },
                    { label: "Weight / Vol / Sub QTY", value: viewOrderModal.order.weightvolsubqty || viewOrderModal.order.weightVolSubQty },
                    { label: "Concentration", value: viewOrderModal.order.concentration },
                    { label: "Remarks", value: viewOrderModal.order.remarks },
                  ].map(({ label, value }) => (
                    <div key={label} className="pd-field">
                      <span className="pd-label">{label}</span>
                      <span className="pd-value">{value ?? <span style={{ color: "#aaa" }}>—</span>}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* IDs */}
              <div className="pd-card">
                <div className="pd-card-header"><i className="fa fa-barcode pd-card-icon" /><span>IDs</span></div>
                <div className="pd-fields">
                  {[
                    { label: "Company Internal No", value: viewOrderModal.order.companyinternalno || viewOrderModal.order.companyInternalNo },
                    {
                      label: "SAP Material No", value: (userRole?.role?.toLowerCase() === "podept" || userRole?.role?.toLowerCase() === "purchase department") ? (
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={pdEditForm.sapmaterialno}
                          onChange={(e) => setPdEditForm({ ...pdEditForm, sapmaterialno: e.target.value })}
                        />
                      ) : (viewOrderModal.order.sapmaterialno || viewOrderModal.order.sapMaterialNo)
                    },
                    { label: "SAP Order No", value: viewOrderModal.order.sapOrderNumber },
                    { label: "Expiry Date", value: formatToDDMMYY(viewOrderModal.order.expiryDate) },
                    { label: "Order Date", value: formatToDDMMYY(viewOrderModal.order.orderdate) },
                  ].map(({ label, value }) => (
                    <div key={label} className="pd-field">
                      <span className="pd-label">{label}</span>
                      <span className="pd-value">{value ?? <span style={{ color: "#aaa" }}>—</span>}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financials */}
              <div className="pd-card">
                <div className="pd-card-header"><i className="fa fa-euro-sign pd-card-icon" /><span>Financials</span></div>
                <div className="pd-fields">
                  {[
                    { label: "Price", value: viewOrderModal.order.price },
                    { label: "Budget No", value: viewOrderModal.order.budgetno },
                    { label: "Ordered By", value: viewOrderModal.order.orderedby },
                    { label: "Status", value: viewOrderModal.order.status },
                    { label: "Rejection Reason", value: viewOrderModal.order.rejectReason || viewOrderModal.order.rejectreason },
                  ].map(({ label, value }) => (
                    <div key={label} className="pd-field">
                      <span className="pd-label">{label}</span>
                      <span className="pd-value">{value ?? <span style={{ color: "#aaa" }}>—</span>}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Ownership */}
              <div className="pd-card">
                <div className="pd-card-header"><i className="fa fa-users pd-card-icon" /><span>Ownership</span></div>
                <div className="pd-fields">
                  {[
                    { label: "Group Name", value: viewOrderModal.order.groupName },
                    { label: "Added By", value: viewOrderModal.order.createdBy || viewOrderModal.order.userName },
                    {
                      label: "LM Approval", value: (() => {
                        const o = viewOrderModal.order;
                        const approved = o.labApproved === true || o.labApproved === "true" || o.labApproved === 1;
                        const rejected = o.status?.toLowerCase() === "rejected";
                        if (approved) return "Approved";
                        if (rejected) return "Rejected";   // LM rejected
                        return "Pending";
                      })()
                    },
                    {
                      label: "GL Approval", value: (() => {
                        const o = viewOrderModal.order;
                        const glApproved = o.adminApproved === true || o.adminApproved === "true" || o.adminApproved === 1;
                        const lmApproved = o.labApproved === true || o.labApproved === "true" || o.labApproved === 1;
                        const rejected = o.status?.toLowerCase() === "rejected";
                        if (glApproved) return "Approved";
                        if (lmApproved && rejected) return "Rejected";   // GL rejected (only after LM approved)
                        return "Pending";
                      })()
                    },
                  ].map(({ label, value }) => (
                    <div key={label} className="pd-field">
                      <span className="pd-label">{label}</span>
                      <span className="pd-value">{value ?? <span style={{ color: "#aaa" }}>—</span>}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Delivery Info — shown when any delivery field is populated */}
              {(viewOrderModal.order.storageLocation || viewOrderModal.order.orderType || viewOrderModal.order.barcodeInfo) && (
                <div className="pd-card" style={{ gridColumn: "2 / 4" }}>
                  <div className="pd-card-header"><i className="fa fa-truck pd-card-icon" /><span>Delivery Info</span></div>
                  <div className="pd-fields">
                    {[
                      { label: "Storage Location", value: viewOrderModal.order.storageLocation },
                      { label: "Order Type", value: viewOrderModal.order.orderType },
                      { label: "Barcode Info", value: viewOrderModal.order.barcodeInfo },
                    ].map(({ label, value }) => (
                      <div key={label} className="pd-field">
                        <span className="pd-label">{label}</span>
                        <span className="pd-value">{value ?? <span style={{ color: "#aaa" }}>—</span>}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Chemical Risk Assessment — fine chemical orders only */}
              {isFineChemical(viewOrderModal.order) && (
                <div className="pd-card" style={{ gridColumn: "1 / 4" }}>
                  <div className="pd-card-header"><i className="fa fa-flask pd-card-icon" /><span>Chemical Risk Assessment</span></div>
                  <div className="pd-fields">
                    {[
                      { label: "Application of Hazardous Substance", value: viewOrderModal.order.applicationOfHazardousSubstance },
                      { label: "Concentration / Working Volume", value: viewOrderModal.order.concentrationWorkingVolume },
                      { label: "Lab No. Working with this Chemical", value: viewOrderModal.order.labNoWorkingWithChemical },
                      { label: "No. of Employees Working with this Chemical", value: viewOrderModal.order.numberOfEmployees },
                      { label: "Handling Duration > 15min/day?", value: viewOrderModal.order.handlingDurationGreater15Min },
                      { label: "Hazardous Due to Skin Contact?", value: viewOrderModal.order.hazardousDueToSkinContact },
                    ].map(({ label, value }) => (
                      <div key={label} className="pd-field">
                        <span className="pd-label">{label}</span>
                        <span className="pd-value">{value ?? <span style={{ color: "#aaa" }}>—</span>}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Attachments */}
              <div className="pd-card" style={{ gridColumn: "1 / 4" }}>
                <div className="pd-card-header"><i className="fa fa-paperclip pd-card-icon" /><span>Attachments</span></div>
                <div className="pd-attachment">
                  <AttachmentList
                    module="orders"
                    id={viewOrderModal.order.orderId}
                    legacyFileName={viewOrderModal.order.fileName || viewOrderModal.order.safetydatasheet}
                  />
                </div>
              </div>
              {/* Purchase Department Notes */}
              <div className="pd-card" style={{ gridColumn: "1 / 4" }}>
                <div className="pd-card-header">
                  <i className="fa fa-comment pd-card-icon" />
                  <span>Purchase Department Notes</span>
                </div>

                {/* Replaced .pd-fields with a simple padded container for a full-width layout */}
                <div style={{ padding: "16px" }}>
                  {(userRole?.role?.toLowerCase() === "podept" || userRole?.role?.toLowerCase() === "purchase department") ? (
                    <textarea
                      className="form-control"
                      rows={2}
                      placeholder="Add notes here (e.g., material unavailable, alternative vendor, price changes)..."
                      value={pdEditForm.pdMessage}
                      onChange={(e) => setPdEditForm({ ...pdEditForm, pdMessage: e.target.value })}
                      style={{
                        width: "100%",
                        resize: "vertical",
                        borderRadius: "6px"
                      }}
                    />
                  ) : (

                    <div style={{
                      padding: "12px 16px",
                      backgroundColor: "#f8f9fa",
                      border: "1px solid #e9ecef",
                      borderRadius: "6px",
                      color: viewOrderModal.order.pdMessage ? "#212529" : "#6c757d",
                      minHeight: "48px"
                    }}>
                      {viewOrderModal.order.pdMessage || <em>No notes provided.</em>}
                    </div>
                  )}
                </div>
              </div>

            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18, gap: "12px" }}>
              {(userRole?.role?.toLowerCase() === "podept" || userRole?.role?.toLowerCase() === "purchase department") && (
                <button className="btn btn-primary" onClick={handlePdSave}>Save Changes</button>
              )}
              <button className="btn btn-secondary" onClick={() => setViewOrderModal({ open: false, order: null })}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Confirmation Modal */}
      {rejectModal.open && (
        <div className="reject-modal-overlay">
          <div className="reject-modal">
            <h5 className="reject-modal-title">
              <i className="fa fa-exclamation-triangle me-2 text-danger" />
              Confirm Rejection
            </h5>
            <p className="reject-modal-subtitle">
              Are you sure you want to reject this order?
            </p>
            <div className="reject-modal-field">
              <label className="reject-modal-label">Rejection Reason <span className="text-danger">*</span></label>
              <textarea
                className="reject-modal-textarea"
                rows={4}
                placeholder="Please provide a reason for rejection..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </div>
            <div className="reject-modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setRejectModal({ open: false, order: null })}
              >
                No, Cancel
              </button>
              <button
                className="btn btn-danger"
                disabled={!rejectReason.trim()}
                onClick={async () => {
                  if (rejectModal.order) {
                    await handleApproval(rejectModal.order, false);
                    setRejectModal({ open: false, order: null });
                  }
                }}
              >
                Yes, Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🟢 GENERAL INVENTORY DELIVERY MODAL POPUP */}
      {generalDeliveryModal.open && (
        <div className="reject-modal-overlay">
          <div className="reject-modal">
            <h5 className="reject-modal-title">
              <i className="fa fa-truck me-2 text-success" />
              General Inventory Delivery Log
            </h5>

            {/* Your Original Storage Location Text Field */}
            <div className="reject-modal-field">
              <label className="reject-modal-label">Storage Location<span className="text-danger">*</span></label>
              <input
                type="text"
                className="form-control"
                placeholder="Enter tracking reference, room target or comments..."
                value={generalDeliveryTextField}
                onChange={(e) => setGeneralDeliveryTextField(e.target.value)}
                style={{ width: "100%", padding: "8px 12px", borderRadius: "8px", border: "1px solid #e0e6ef", fontSize: "14px" }}
              />
            </div>
            {/* NEW Expiry Date Field */}
            <div className="reject-modal-field">
              <label className="reject-modal-label">Expiry Date <span className="text-danger">*</span></label>
              <input
                type="date"
                className="form-control"
                value={generalDeliveryExpiryDate}
                onChange={(e) => setGeneralDeliveryExpiryDate(e.target.value)}
                style={{ width: "100%", padding: "8px 12px", borderRadius: "8px", border: "1px solid #e0e6ef", fontSize: "14px" }}
              />
            </div>

            <div className="reject-modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setGeneralDeliveryModal({ open: false, order: null });
                  setGeneralDeliveryTextField("");
                  setGeneralDeliveryExpiryDate("");
                  setGeneralDeliveryBarcodes([]);
                }}
              >
                Cancel
              </button>
              <button
                className="btn btn-success"
                disabled={!generalDeliveryTextField.trim()}
                onClick={async () => {
                  if (generalDeliveryModal.order) {
                    await handleOrder(generalDeliveryModal.order, "Delivered", {
                      storageLocation: generalDeliveryTextField,
                      expiryDate: generalDeliveryExpiryDate,
                    });
                    setGeneralDeliveryModal({ open: false, order: null });
                    setGeneralDeliveryTextField("");
                    setGeneralDeliveryExpiryDate("");

                  }
                }}
              >
                Confirm Delivery
              </button
              >

            </div>
          </div>
        </div>
      )}
      {/* Ordered Modal Popup */}
      {orderedModal.open && (
        <div className="reject-modal-overlay">
          <div className="reject-modal">
            <h5 className="reject-modal-title">
              <i className="fa fa-shopping-cart me-2 text-primary" />
              Confirm Order
            </h5>

            <div className="reject-modal-field">
              <label className="reject-modal-label">Enter SAP Order number <span className="text-danger">*</span></label>
              <input
                type="text"
                className="form-control"
                placeholder="SAP Order number..."
                value={sapOrderNumber}
                onChange={(e) => setSapOrderNumber(e.target.value)}
                style={{ width: "100%", padding: "8px 12px", borderRadius: "8px", border: "1px solid #e0e6ef", fontSize: "14px" }}
              />
            </div>

            <div className="reject-modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setOrderedModal({ open: false, order: null })}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                disabled={!sapOrderNumber.trim()}
                onClick={async () => {
                  if (orderedModal.order) {
                    await handleOrder(orderedModal.order, "Ordered", {
                      sapOrderNumber: sapOrderNumber
                    });
                    setOrderedModal({ open: false, order: null });
                    setSapOrderNumber("");
                  }
                }}
              >
                Submit Order
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Orders;
