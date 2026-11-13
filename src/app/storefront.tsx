"use client";

import { useState } from "react";
import type { Product } from "@/lib/store";

import { AnnouncementBar } from "./components/AnnouncementBar";
import { AssistantPanel } from "./components/AssistantPanel";
import { AssistantPromo } from "./components/AssistantPromo";
import { CartDrawer } from "./components/CartDrawer";
import { CatalogSection } from "./components/CatalogSection";
import { CheckoutModal } from "./components/CheckoutModal";
import { HeroSection } from "./components/HeroSection";
import { OrderSuccessModal } from "./components/OrderSuccessModal";
import { SiteFooter } from "./components/SiteFooter";
import { StorefrontHeader } from "./components/StorefrontHeader";
import { TrustStrip } from "./components/TrustStrip";

import { useAssistant } from "./features/assistant";
import { useCart } from "./features/cart";
import { categories, useCatalog } from "./features/catalog";
import { useCheckout } from "./features/checkout";

export default function Storefront() {
  const catalog = useCatalog();
  const cart = useCart(catalog.products);
  const assistant = useAssistant();
  const checkout = useCheckout(cart.cart, cart.setCart, cart.setOrders);
  const [cartOpen, setCartOpen] = useState(false);

  const {
    products,
    storeStatus,
    catalogNotice,
    activeCategory,
    setActiveCategory,
    search,
    setSearch,
    filteredProducts,
  } = catalog;

  const {
    cartItems,
    cartCount,
    subtotal,
    shipping,
    orderTotal,
    addToCart,
    updateQuantity,
  } = cart;

  const {
    assistantMode,
    chatMessages,
    chatInput,
    chatLoading,
    chatError,
    assistantOpen,
    setAssistantOpen,
    chatEndRef,
    chatInputRef,
    suggestions,
    submitChat,
    handleChatKeyDown,
    setChatInput,
  } = assistant;

  const {
    checkoutOpen,
    setCheckoutOpen,
    orderError,
    orderSuccess,
    setOrderSuccess,
    customerName,
    setCustomerName,
    customerEmail,
    setCustomerEmail,
    shippingAddress,
    setShippingAddress,
    placeOrder,
    openCheckout,
  } = checkout;

  function handleAddToCart(product: Product) {
    addToCart(product);
    setCartOpen(true);
  }

  function handleCheckoutOpen() {
    setCartOpen(false);
    openCheckout();
  }

  return (
    <main>
      <AnnouncementBar />

      <StorefrontHeader
        cartCount={cartCount}
        onFocusSearch={() => document.getElementById("store-search")?.focus()}
        onOpenAssistant={() => setAssistantOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onSelectCategory={(category) => setActiveCategory(category)}
      />

      <HeroSection />

      <TrustStrip />

      <CatalogSection
        activeCategory={activeCategory}
        catalogNotice={catalogNotice}
        categories={categories}
        filteredProducts={filteredProducts}
        onAddToCart={handleAddToCart}
        onResetFilters={() => {
          setSearch("");
          setActiveCategory("All");
        }}
        onSearchChange={setSearch}
        onSelectCategory={setActiveCategory}
        products={products}
        search={search}
      />

      <AssistantPromo onOpenAssistant={() => setAssistantOpen(true)} />

      {assistantOpen ? (
        <AssistantPanel
          assistantMode={assistantMode}
          chatEndRef={chatEndRef}
          chatError={chatError}
          chatInput={chatInput}
          chatInputRef={chatInputRef}
          chatLoading={chatLoading}
          chatMessages={chatMessages}
          chatInputOnChange={setChatInput}
          onAddToCart={handleAddToCart}
          onClose={() => setAssistantOpen(false)}
          onKeyDown={handleChatKeyDown}
          onPrompt={(prompt) => void submitChat(undefined, prompt)}
          onSubmit={(event) => void submitChat(event)}
          storeStatus={storeStatus}
          suggestions={suggestions}
        />
      ) : null}

      <SiteFooter />

      {cartOpen ? (
        <CartDrawer
          cartCount={cartCount}
          cartItems={cartItems}
          onCheckout={handleCheckoutOpen}
          onClose={() => setCartOpen(false)}
          onUpdateQuantity={updateQuantity}
          shipping={shipping}
          subtotal={subtotal}
        />
      ) : null}

      {checkoutOpen ? (
        <CheckoutModal
          cartItems={cartItems}
          customerEmail={customerEmail}
          customerName={customerName}
          onClose={() => setCheckoutOpen(false)}
          onEmailChange={setCustomerEmail}
          onNameChange={setCustomerName}
          onSubmit={(event) => void placeOrder(event)}
          onShippingChange={setShippingAddress}
          orderError={orderError}
          shippingAddress={shippingAddress}
          shipping={shipping}
          orderTotal={orderTotal}
        />
      ) : null}

      <OrderSuccessModal onClose={() => setOrderSuccess(null)} order={orderSuccess} />
    </main>
  );
}
