import { X, Plus, Minus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { removeCart, UpdateQuantity } from "../../store/slices/cartSlice";
import { toggleCart, toggleSidebar } from "../../store/slices/popupSlice";
import { formatPKR } from "../../lib/currency";

const CartSidebar = () => {
  const dispatch = useDispatch();
  const { isCartOpen } = useSelector((state) => state.popup);
  const { cart } = useSelector((state) => state.cart);
console.log("isCartOpen:", isCartOpen);
  console.log("cart data:", cart);
  const updateQuantity = (id, quantity) => {
    if (quantity <= 0) {
      dispatch(removeCart(id));
    } else {
      dispatch(UpdateQuantity({ id, quantity }));
    }
  };
  let total = 0;
  if (cart) {
    total = cart.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0
    );
  }
 console.log(cart);
  if (!isCartOpen) return null;
  return (
    <>
      {/* overLay */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
        onClick={() => dispatch(toggleCart())}
      />
      {/* Cart Sidebar */}
      <div className="fixed right-0 top-0 h-full w-96 z-50 glass-panel animate-slide-in-right overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-[hsla(var(--glass-border))]">
          <h2 className="text-xl font-semibold text-primary">Shopping Cart</h2>
          <button
            className="p-2 rounded-lg glass-card hover:glow-on-hover animate-smooth"
            onClick={() => dispatch(toggleCart())}
          >
            <X className="w-5 h-5 text-primary" />
          </button>
        </div>
        <div className="p-6">
          {cart && cart.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Your Cart is Empty</p>
              <Link
                to={"/products"}
                className="inline-block mt-4 px-6 py-2 gradient-primary text-primary-foreground rounded-lg hover:glow-on-hover animate-smooth"
                onClick={() => dispatch(toggleCart())}
              >
                Browse Product
              </Link>
            </div>
          ) : (
            <>
              {/* Cart Item */}
              <div className="space-y-4 mb-6">
                {cart &&
                  cart.map((item) => {
                    return (
                      <div key={item.product.id} className="glass-card p-4">
                        <div className="flex items-start space-x-4">
                          <img
                            src={item.product.images[0].url}
                            alt={item.product.name}
                            className="w-16 h-16 object-cover rounded-lg flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-foreground truncate">
                              {item.product.name}
                            </h3>
                            <p className="text-primary font-semibold">
                              {formatPKR(item.product.price)}
                            </p>
                            {/* Quantity Control */}
                            <div className="flex items-center gap-2 mt-1">
                              <button
                              disabled={item.quantity===1}
                                onClick={() => {
                                  updateQuantity(
                                    item.product.id,
                                    item.quantity - 1
                                  );
                                }}
                                className="p-1 rounded glass-card hover:glow-on-hover animate-smooth"
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <span className="w-8 text-center font-semibold">
                                {item.quantity}
                              </span>
                              {/* Plus Icons */}
                              <button
                                onClick={() => {
                                  updateQuantity(
                                    item.product.id,
                                    item.quantity + 1
                                  );
                                }}
                                className="p-1 rounded glass-card hover:glow-on-hover animate-smooth"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() =>
                                  dispatch(removeCart(item.product.id))
                                }
                                className="p-1 rounded glass-card hover:glow-on-hover animate-smooth ml-2 text-destructive"
                              >
                                <Trash2 className="w-4 h-4 text-destructive-foreground" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
              {/* Total */}
              <div className="border-t border-[hsla(var(--glass-border))] pt-4">
                <div className="flex justify-between items-start mb-4">
                  <span className="text-lg font-semibold">Subtotal:</span>
                  <span className="text-xl font-bold text-primary">
                    {formatPKR(total)}
                  </span>
                </div>
                <Link
                  className="w-full block py-3 text-center gradient-primary text-primary-foreground rounded-lg hover:glow-on-hover animate-smooth font-semibold"
                  to={"/cart"}
                  onClick={() => dispatch(toggleCart())}
                >
                  View Cart & CheckOut
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default CartSidebar;