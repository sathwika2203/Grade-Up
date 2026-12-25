
const styles = {
  container: {
    display: "flex",
    minHeight: "100vh",
    background: "#f5fbf7",
    fontFamily: "Arial, sans-serif",
    fontSize: "14px"
  },
  sidebar: {
    width: "220px",
    flexShrink: 0,
    background: "#064e3b",
    color: "white",
    padding: "24px 12px",
    display: "flex",
    flexDirection: "column"
  },
  logo: {
    margin: "0 9px 24px",
    fontSize: "24px",
    fontWeight: "bold",
    color: "#a7f3d0"
  },
  role: {
    color: "#a7f3d0",
    fontSize: "11px",
    letterSpacing: "1px",
    margin: "0 9px 16px"
  },
  menuItem: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "13px 10px",
    marginBottom: "7px",
    borderRadius: "7px",
    cursor: "pointer",
    fontSize: "13px",
    transition: "0.2s"
  },
  logout: {
    marginTop: "auto",
    padding: "11px 12px",
    border: "1px solid #6ee7b7",
    borderRadius: "7px",
    background: "transparent",
    color: "white",
    cursor: "pointer",
    fontSize: "13px"
  },
  main: {
    flex: 1,
    minWidth: 0,
    padding: "24px 28px"
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "20px",
    marginBottom: "26px"
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: "14px"
  },
  eyebrow: {
    color: "#059669",
    fontSize: "11px",
    fontWeight: "bold",
    letterSpacing: "1px"
  },
  heading: {
    color: "#064e3b",
    fontSize: "26px",
    margin: "7px 0"
  },
  subtitle: {
    color: "#718579",
    fontSize: "14px",
    lineHeight: 1.6
  },
  relative: {
    position: "relative"
  },
  profile: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    background: "white",
    padding: "10px 14px",
    border: "none",
    borderRadius: "8px",
    boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
    fontSize: "14px",
    cursor: "pointer",
    color: "#064e3b"
  },
  profileRole: {
    display: "block",
    color: "#718579",
    fontSize: "12px",
    marginTop: "3px"
  },
  profileDropdown: {
    position: "absolute",
    top: "48px",
    right: 0,
    width: "210px",
    background: "white",
    border: "1px solid #e1f2e8",
    borderRadius: "8px",
    boxShadow: "0 5px 18px rgba(0,0,0,0.12)",
    zIndex: 10,
    padding: "6px"
  },
  dropdownItem: {
    width: "100%",
    textAlign: "left",
    padding: "12px 13px",
    border: "none",
    background: "white",
    color: "#064e3b",
    cursor: "pointer",
    fontSize: "14px",
    borderRadius: "5px"
  },
  dropdownLogout: {
    width: "100%",
    textAlign: "left",
    padding: "12px 13px",
    border: "none",
    borderTop: "1px solid #e1f2e8",
    background: "white",
    color: "#dc2626",
    cursor: "pointer",
    fontSize: "14px"
  },
  notificationButton: {
    position: "relative",
    border: "none",
    background: "white",
    borderRadius: "8px",
    width: "44px",
    height: "44px",
    fontSize: "21px",
    cursor: "pointer",
    boxShadow: "0 2px 6px rgba(0,0,0,0.04)"
  },
  badge: {
    position: "absolute",
    top: "-6px",
    right: "-6px",
    minWidth: "19px",
    height: "19px",
    padding: "0 4px",
    borderRadius: "20px",
    background: "#dc2626",
    color: "white",
    fontSize: "11px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center"
  },
  notificationDropdown: {
    position: "absolute",
    top: "52px",
    right: 0,
    width: "350px",
    maxWidth: "85vw",
    background: "white",
    border: "1px solid #e1f2e8",
    borderRadius: "9px",
    boxShadow: "0 5px 18px rgba(0,0,0,0.12)",
    zIndex: 10,
    overflow: "hidden"
  },
  dropdownHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "15px",
    color: "#064e3b",
    fontSize: "15px",
    borderBottom: "1px solid #e1f2e8"
  },
  markAllButton: {
    border: "none",
    background: "transparent",
    color: "#059669",
    fontSize: "13px",
    cursor: "pointer"
  },
  notificationList: {
    maxHeight: "340px",
    overflowY: "auto"
  },
  notificationItem: {
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
    padding: "14px",
    borderBottom: "1px solid #f0f5f2",
    cursor: "pointer"
  },
  notificationMessage: {
    color: "#064e3b",
    fontSize: "14px",
    margin: "0 0 6px"
  },
  notificationDate: {
    color: "#94a3a0",
    fontSize: "12px"
  },
  unreadDot: {
    color: "#059669",
    fontSize: "12px"
  },
  emptyNotifications: {
    color: "#718579",
    fontSize: "14px",
    padding: "20px",
    textAlign: "center"
  },
  sectionTitle: {
    color: "#064e3b",
    fontSize: "19px",
    margin: "0 0 10px"
  },
  cards: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: "16px",
    marginTop: "16px"
  },
  card: {
    background: "white",
    padding: "22px",
    borderRadius: "9px",
    border: "1px solid #e1f2e8",
    boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
    minHeight: "130px",
    boxSizing: "border-box"
  },
  icon: {
    fontSize: "23px",
    background: "#ecfdf5",
    width: "42px",
    height: "42px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "8px"
  },
  cardTitle: {
    color: "#718579",
    fontSize: "14px",
    marginTop: "12px"
  },
  cardValue: {
    color: "#047857",
    fontSize: "27px",
    margin: "7px 0 0"
  },
  section: {
    background: "white",
    padding: "22px",
    borderRadius: "10px",
    border: "1px solid #e1f2e8",
    marginTop: "22px"
  },
  actions: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: "14px",
    marginTop: "16px"
  },
  actionButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "9px",
    padding: "14px 16px",
    border: "1px solid #d1fae5",
    borderRadius: "8px",
    background: "#f0fdf4",
    color: "#047857",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "bold",
    minHeight: "52px"
  },
  courseList: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
    gap: "14px",
    marginTop: "16px"
  },
  courseCard: {
    padding: "18px",
    border: "1px solid #d1fae5",
    borderRadius: "8px",
    background: "#f0fdf4",
    minHeight: "110px",
    boxSizing: "border-box"
  },
  courseName: {
    color: "#047857",
    fontSize: "16px",
    margin: "0 0 12px"
  },
  courseInfo: {
    color: "#718579",
    fontSize: "14px",
    margin: "8px 0",
    lineHeight: 1.5
  },
  message: {
    color: "#718579",
    fontSize: "14px",
    marginTop: "16px"
  },
  error: {
    color: "#dc2626",
    fontSize: "14px",
    marginTop: "16px"
  },
  footer: {
    textAlign: "center",
    color: "#94a3a0",
    fontSize: "13px",
    marginTop: "28px"
  },
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.45)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "18px",
    zIndex: 100
  },
  modal: {
    position: "relative",
    width: "100%",
    maxWidth: "460px",
    background: "white",
    borderRadius: "12px",
    padding: "26px",
    boxShadow: "0 10px 35px rgba(0,0,0,0.18)"
  },
  closeButton: {
    position: "absolute",
    top: "14px",
    right: "16px",
    border: "none",
    background: "transparent",
    color: "#718579",
    fontSize: "19px",
    cursor: "pointer"
  },
  modalTitle: {
    color: "#064e3b",
    fontSize: "22px",
    margin: "0 0 9px"
  },
  modalSubtitle: {
    color: "#718579",
    fontSize: "14px",
    lineHeight: 1.6,
    marginBottom: "18px"
  },
  inputLabel: {
    display: "block",
    color: "#064e3b",
    fontSize: "14px",
    fontWeight: "bold",
    margin: "14px 0 7px"
  },
  formInput: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px 13px",
    border: "1px solid #cce9d8",
    borderRadius: "7px",
    outline: "none",
    fontSize: "14px"
  },
  primaryButton: {
    width: "100%",
    marginTop: "18px",
    padding: "12px 16px",
    border: "none",
    borderRadius: "7px",
    background: "#047857",
    color: "white",
    fontWeight: "bold",
    fontSize: "13px",
    cursor: "pointer"
  },
  formError: {
    color: "#dc2626",
    fontSize: "14px",
    marginTop: "12px"
  },
  formSuccess: {
    color: "#047857",
    fontSize: "14px",
    marginTop: "12px"
  },
  logoutIcon: {
    width: "48px",
    height: "48px",
    borderRadius: "50%",
    background: "#ecfdf5",
    color: "#047857",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "26px",
    marginBottom: "15px"
  },
  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "11px",
    marginTop: "22px"
  },
  cancelButton: {
    padding: "11px 16px",
    border: "1px solid #d1fae5",
    borderRadius: "7px",
    background: "white",
    color: "#047857",
    cursor: "pointer",
    fontSize: "13px"
  },
  confirmLogoutButton: {
    padding: "11px 16px",
    border: "none",
    borderRadius: "7px",
    background: "#dc2626",
    color: "white",
    cursor: "pointer",
    fontSize: "13px"
  }
};

export default InstructorDashboard;
