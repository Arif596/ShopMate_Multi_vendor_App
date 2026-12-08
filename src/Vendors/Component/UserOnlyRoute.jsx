import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";

// Pages wrapped in this are for customers (and guests).
// A logged-in Vendor is sent to their dashboard instead.
const UserOnlyRoute = ({ children }) => {
  const user = useSelector((state) => state.auth?.authUser);
  if (user?.role === "Vendor") return <Navigate to="/vendor/dashboard" replace />;
  return children;
};

export default UserOnlyRoute;