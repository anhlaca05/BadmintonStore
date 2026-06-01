let authMode = "login";
let saleCountdownTimer = null;
let detailQuantity = 1;
let activeDetailProduct = null;
let pendingCheckoutItems = [];
let checkoutSource = "cart";

const STORAGE_USERS_KEY = "badmintonUsers";
const STORAGE_CURRENT_USER_KEY = "badmintonCurrentUser";
const STORAGE_CART_KEY = "badmintonCartItems";

function createSeedFromText(text) {
    return (text || "").split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

function parsePriceToNumber(priceText) {
    return Number((priceText || "").replace(/[^\d]/g, "")) || 0;
}

function formatCurrencyVnd(value) {
    return `${value.toLocaleString("vi-VN")}đ`;
}

function setPageView(view, smoothScroll = true) {
    const sections = document.querySelectorAll(".page-section");
    const navLinks = document.querySelectorAll(".nav-link");

    sections.forEach((section) => {
        const sectionName = section.dataset.section;
        const shouldShow = view === "home"
            ? sectionName !== "lab"
            : sectionName === view;
        section.classList.toggle("hidden-section", !shouldShow);
    });

    navLinks.forEach((link) => {
        link.classList.toggle("active", link.dataset.view === view);
    });

    if (!smoothScroll) {
        return;
    }

    const targetSection = view === "home"
        ? document.querySelector(".banner")
        : document.querySelector(`.page-section[data-section="${view}"]`);

    if (targetSection) {
        targetSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

function initSaleCountdown() {
    const daysEl = document.getElementById("sale-days");
    const hoursEl = document.getElementById("sale-hours");
    const minutesEl = document.getElementById("sale-minutes");
    const secondsEl = document.getElementById("sale-seconds");

    if (!daysEl || !hoursEl || !minutesEl || !secondsEl) {
        return;
    }

    const now = new Date();
    const campaignEnd = new Date(now);
    campaignEnd.setDate(now.getDate() + 3);
    campaignEnd.setHours(23, 59, 59, 999);

    const updateCountdown = () => {
        const distance = campaignEnd - new Date();
        if (distance <= 0) {
            daysEl.innerText = "00";
            hoursEl.innerText = "00";
            minutesEl.innerText = "00";
            secondsEl.innerText = "00";
            clearInterval(saleCountdownTimer);
            return;
        }

        const days = Math.floor(distance / (1000 * 60 * 60 * 24));
        const hours = Math.floor((distance / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((distance / (1000 * 60)) % 60);
        const seconds = Math.floor((distance / 1000) % 60);

        daysEl.innerText = String(days).padStart(2, "0");
        hoursEl.innerText = String(hours).padStart(2, "0");
        minutesEl.innerText = String(minutes).padStart(2, "0");
        secondsEl.innerText = String(seconds).padStart(2, "0");
    };

    updateCountdown();
    clearInterval(saleCountdownTimer);
    saleCountdownTimer = setInterval(updateCountdown, 1000);
}

function getUsers() {
    const rawUsers = localStorage.getItem(STORAGE_USERS_KEY);
    return rawUsers ? JSON.parse(rawUsers) : [];
}

function saveUsers(users) {
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
}

function setCurrentUser(user) {
    localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(user));
}

function getCurrentUser() {
    const rawUser = localStorage.getItem(STORAGE_CURRENT_USER_KEY);
    return rawUser ? JSON.parse(rawUser) : null;
}

function clearCurrentUser() {
    localStorage.removeItem(STORAGE_CURRENT_USER_KEY);
}

function closeProfileDropdown() {
    const profileDropdown = document.getElementById("profile-dropdown");
    if (profileDropdown) {
        profileDropdown.classList.add("hidden");
    }
}

function updateAuthUI() {
    const authActions = document.getElementById("auth-actions");
    const profileMenu = document.getElementById("profile-menu");
    const profileName = document.getElementById("profile-name");
    const currentUser = getCurrentUser();

    if (currentUser) {
        authActions.classList.add("hidden");
        profileMenu.classList.remove("hidden");
        profileName.innerText = currentUser.name;
        return;
    }

    profileMenu.classList.add("hidden");
    authActions.classList.remove("hidden");
    closeProfileDropdown();
}

function setAuthMode(mode) {
    authMode = mode;
    const authTitle = document.getElementById("auth-title");
    const authName = document.getElementById("auth-name");
    const authSubmit = document.getElementById("auth-submit");
    const authSwitchLabel = document.getElementById("auth-switch-label");
    const switchAuthMode = document.getElementById("switch-auth-mode");

    if (mode === "register") {
        authTitle.innerText = "Đăng ký";
        authName.classList.remove("hidden");
        authName.required = true;
        authSubmit.innerText = "Tạo tài khoản";
        authSwitchLabel.innerText = "Đã có tài khoản? ";
        switchAuthMode.innerText = "Đăng nhập";
        return;
    }

    authTitle.innerText = "Đăng nhập";
    authName.classList.add("hidden");
    authName.required = false;
    authSubmit.innerText = "Đăng nhập";
    authSwitchLabel.innerText = "Chưa có tài khoản? ";
    switchAuthMode.innerText = "Đăng ký";
}

function openAuthModal(mode) {
    const authModal = document.getElementById("auth-modal");
    const authForm = document.getElementById("auth-form");
    setAuthMode(mode);
    authForm.reset();
    authModal.classList.remove("hidden");
}

function closeAuthModal() {
    const authModal = document.getElementById("auth-modal");
    authModal.classList.add("hidden");
}

function normalizeCartItems(items) {
    return (items || []).map((item) => ({
        ...item,
        quantity: Math.max(1, Number(item.quantity) || 1),
        selected: item.selected !== false
    }));
}

function getCartItems() {
    const rawCart = localStorage.getItem(STORAGE_CART_KEY);
    const parsed = rawCart ? JSON.parse(rawCart) : [];
    return normalizeCartItems(parsed);
}

function saveCartItems(items) {
    localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(normalizeCartItems(items)));
}

function updateCartCount() {
    const cartCountElement = document.getElementById("cart-count");
    if (!cartCountElement) {
        return;
    }

    const cartItems = getCartItems();
    const count = cartItems.reduce((total, item) => total + item.quantity, 0);
    cartCountElement.innerText = count;
}

function getProductDataFromCard(card) {
    return {
        id: card.dataset.id,
        brand: card.dataset.brand,
        name: card.querySelector("h3")?.innerText || "",
        description: card.querySelector("p")?.innerText || "",
        price: card.querySelector(".price")?.innerText || "",
        image: card.querySelector("img")?.src || ""
    };
}

function getProductDataFromButton(buttonElement) {
    const card = buttonElement.closest(".product-card");
    if (!card) {
        return null;
    }

    return getProductDataFromCard(card);
}

function addProductToCart(product, quantity = 1) {
    const cartItems = getCartItems();
    const existedItem = cartItems.find((item) => item.id === product.id);

    if (existedItem) {
        existedItem.quantity += quantity;
    } else {
        cartItems.push({ ...product, quantity, selected: true });
    }

    saveCartItems(cartItems);
    updateCartCount();
}

function renderCartModal() {
    const cartItemsContainer = document.getElementById("cart-items");
    const cartTotalElement = document.getElementById("cart-total");
    const cartSelectAll = document.getElementById("cart-select-all");
    const cartItems = getCartItems();

    if (cartItems.length === 0) {
        cartItemsContainer.innerHTML = "<p>Giỏ hàng của bạn đang trống.</p>";
        cartTotalElement.innerText = "0đ";
        cartSelectAll.checked = false;
        return;
    }

    const allSelected = cartItems.every((item) => item.selected);
    cartSelectAll.checked = allSelected;

    let totalAmount = 0;
    cartItemsContainer.innerHTML = cartItems
        .map((item) => {
            const itemPrice = parsePriceToNumber(item.price);
            const itemTotal = itemPrice * item.quantity;
            if (item.selected) {
                totalAmount += itemTotal;
            }

            return `
                <div class="cart-item">
                    <div class="cart-item-product">
                        <input type="checkbox" ${item.selected ? "checked" : ""} onchange="toggleCartItem('${item.id}', this.checked)">
                        <img src="${item.image}" alt="${item.name}">
                        <div>
                            <h4>${item.name}</h4>
                            <p>${item.description || ""}</p>
                        </div>
                    </div>
                    <div class="cart-unit-price">${item.price}</div>
                    <div>
                        <div class="cart-qty-control">
                            <button type="button" onclick="changeCartQty('${item.id}', -1)">-</button>
                            <input type="text" value="${item.quantity}" readonly>
                            <button type="button" onclick="changeCartQty('${item.id}', 1)">+</button>
                        </div>
                    </div>
                    <div class="cart-line-total">${formatCurrencyVnd(itemTotal)}</div>
                    <div>
                        <button type="button" class="cart-remove-btn" onclick="removeFromCart('${item.id}')">Xóa</button>
                    </div>
                </div>
            `;
        })
        .join("");

    cartTotalElement.innerText = formatCurrencyVnd(totalAmount);
}

function openCartModal() {
    const currentUser = getCurrentUser();
    if (!currentUser) {
        alert("Vui lòng đăng nhập để xem giỏ hàng.");
        openAuthModal("login");
        return;
    }

    const cartModal = document.getElementById("cart-modal");
    renderCartModal();
    cartModal.classList.remove("hidden");
}

function closeCartModal() {
    const cartModal = document.getElementById("cart-modal");
    cartModal.classList.add("hidden");
}

function removeFromCart(productId) {
    const cartItems = getCartItems().filter((item) => item.id !== productId);
    saveCartItems(cartItems);
    updateCartCount();
    renderCartModal();
}

function changeCartQty(productId, delta) {
    const cartItems = getCartItems().map((item) => {
        if (item.id !== productId) {
            return item;
        }

        return {
            ...item,
            quantity: Math.max(1, item.quantity + delta)
        };
    });

    saveCartItems(cartItems);
    updateCartCount();
    renderCartModal();
}

function toggleCartItem(productId, checked) {
    const cartItems = getCartItems().map((item) => {
        if (item.id !== productId) {
            return item;
        }

        return {
            ...item,
            selected: checked
        };
    });

    saveCartItems(cartItems);
    renderCartModal();
}

function toggleSelectAllInCart(checked) {
    const cartItems = getCartItems().map((item) => ({
        ...item,
        selected: checked
    }));

    saveCartItems(cartItems);
    renderCartModal();
}

function getSelectedCartItems() {
    return getCartItems().filter((item) => item.selected);
}

function renderCheckoutItems() {
    const checkoutItemsEl = document.getElementById("checkout-items");
    const checkoutTotalEl = document.getElementById("checkout-total");

    if (pendingCheckoutItems.length === 0) {
        checkoutItemsEl.innerHTML = "<p>Không có sản phẩm để thanh toán.</p>";
        checkoutTotalEl.innerText = "0đ";
        return;
    }

    let total = 0;
    checkoutItemsEl.innerHTML = pendingCheckoutItems
        .map((item) => {
            const lineTotal = parsePriceToNumber(item.price) * item.quantity;
            total += lineTotal;
            return `
                <div class="checkout-item">
                    <span>${item.name} x ${item.quantity}</span>
                    <strong>${formatCurrencyVnd(lineTotal)}</strong>
                </div>
            `;
        })
        .join("");

    checkoutTotalEl.innerText = formatCurrencyVnd(total);
}

function openCheckoutModal(items, source = "cart") {
    if (!items || items.length === 0) {
        alert("Bạn chưa chọn sản phẩm để mua.");
        return;
    }

    checkoutSource = source;
    pendingCheckoutItems = items.map((item) => ({ ...item }));
    const currentUser = getCurrentUser();
    if (currentUser) {
        document.getElementById("checkout-name").value = currentUser.name || "";
    }
    renderCheckoutItems();
    document.getElementById("checkout-modal").classList.remove("hidden");
}

function closeCheckoutModal() {
    document.getElementById("checkout-modal").classList.add("hidden");
    pendingCheckoutItems = [];
    checkoutSource = "cart";
}

function checkoutFromCart() {
    const selectedItems = getSelectedCartItems();
    if (selectedItems.length === 0) {
        alert("Hãy chọn ít nhất 1 sản phẩm trong giỏ hàng.");
        return;
    }

    openCheckoutModal(selectedItems, "cart");
}

function placeOrder() {
    const name = document.getElementById("checkout-name").value.trim();
    const phone = document.getElementById("checkout-phone").value.trim();
    const address = document.getElementById("checkout-address").value.trim();

    if (!name || !phone || !address) {
        alert("Vui lòng nhập đầy đủ thông tin nhận hàng.");
        return;
    }

    if (checkoutSource === "cart") {
        const selectedIds = new Set(pendingCheckoutItems.map((item) => item.id));
        const remainedItems = getCartItems().filter((item) => !selectedIds.has(item.id));
        saveCartItems(remainedItems);
        updateCartCount();
        renderCartModal();
    }
    document.getElementById("checkout-form").reset();
    closeCheckoutModal();
    closeCartModal();
    alert("Đặt hàng thành công! Shop sẽ xác nhận đơn sớm nhất.");
}

function getGalleryImages(card) {
    const baseImage = card.querySelector("img")?.src || "";
    const brand = card.dataset.brand;
    const sameBrandCards = [...document.querySelectorAll(`.product-card[data-brand="${brand}"]`)];
    const gallery = [baseImage];

    sameBrandCards.forEach((item) => {
        const imageUrl = item.querySelector("img")?.src;
        if (imageUrl && !gallery.includes(imageUrl)) {
            gallery.push(imageUrl);
        }
    });

    return gallery.slice(0, 5);
}

function setDetailMainImage(imageUrl) {
    const mainImage = document.getElementById("detail-main-image");
    mainImage.src = imageUrl;
}

function renderDetailThumbnails(galleryImages) {
    const thumbList = document.getElementById("detail-thumb-list");
    const mainImage = document.getElementById("detail-main-image");

    thumbList.innerHTML = galleryImages
        .map(
            (imgUrl, index) => `
                <div class="detail-thumb-item ${index === 0 ? "active" : ""}" data-image="${imgUrl}">
                    <img src="${imgUrl}" alt="Thumbnail ${index + 1}">
                </div>
            `
        )
        .join("");

    thumbList.querySelectorAll(".detail-thumb-item").forEach((item) => {
        item.addEventListener("click", () => {
            const selectedImage = item.dataset.image;
            mainImage.src = selectedImage;
            thumbList.querySelectorAll(".detail-thumb-item").forEach((thumb) => {
                thumb.classList.remove("active");
            });
            item.classList.add("active");
        });
    });
}

function updateDetailQuantity(value) {
    detailQuantity = Math.max(1, value);
    document.getElementById("detail-qty-input").value = detailQuantity;
}

function openProductDetailByCard(card) {
    const product = getProductDataFromCard(card);
    const modal = document.getElementById("product-detail-modal");
    const titleEl = document.getElementById("detail-title");
    const ratingEl = document.getElementById("detail-rating");
    const reviewEl = document.getElementById("detail-review-count");
    const priceNowEl = document.getElementById("detail-price-now");
    const priceOldEl = document.getElementById("detail-price-old");

    const seed = createSeedFromText(product.id);
    const ratingValue = (4.6 + (seed % 5) * 0.1).toFixed(1);
    const reviews = 240 + (seed % 900);
    const currentPrice = parsePriceToNumber(product.price);
    const oldPrice = Math.round(currentPrice * 1.25 / 1000) * 1000;
    const galleryImages = getGalleryImages(card);

    activeDetailProduct = product;
    titleEl.innerText = product.name;
    ratingEl.innerText = `${ratingValue} ★★★★★`;
    reviewEl.innerText = `${reviews} đánh giá`;
    priceNowEl.innerText = product.price;
    priceOldEl.innerText = formatCurrencyVnd(oldPrice);
    setDetailMainImage(galleryImages[0]);
    renderDetailThumbnails(galleryImages);
    updateDetailQuantity(1);

    modal.classList.remove("hidden");
}

function closeProductDetailModal() {
    const modal = document.getElementById("product-detail-modal");
    modal.classList.add("hidden");
    activeDetailProduct = null;
    updateDetailQuantity(1);
}

function addToCart(buttonElement) {
    const currentUser = getCurrentUser();
    if (!currentUser) {
        alert("Bạn cần đăng nhập hoặc đăng ký để thêm sản phẩm vào giỏ hàng.");
        openAuthModal("login");
        return;
    }

    const product = getProductDataFromButton(buttonElement);
    if (!product) {
        return;
    }

    addProductToCart(product, 1);
    alert(`Đã thêm ${product.name} vào giỏ hàng!`);
}

function detailAddToCart() {
    const currentUser = getCurrentUser();
    if (!currentUser) {
        alert("Bạn cần đăng nhập hoặc đăng ký để thêm sản phẩm vào giỏ hàng.");
        openAuthModal("login");
        return;
    }

    if (!activeDetailProduct) {
        return;
    }

    addProductToCart(activeDetailProduct, detailQuantity);
    alert(`Đã thêm ${detailQuantity} ${activeDetailProduct.name} vào giỏ hàng!`);
}

function buyNow(buttonElement) {
    const currentUser = getCurrentUser();
    if (!currentUser) {
        alert("Bạn cần đăng nhập để mua hàng.");
        openAuthModal("login");
        return;
    }

    const product = getProductDataFromButton(buttonElement);
    if (!product) {
        return;
    }

    openCheckoutModal([{ ...product, quantity: 1 }], "direct");
}

function detailBuyNow() {
    const currentUser = getCurrentUser();
    if (!currentUser) {
        alert("Bạn cần đăng nhập để mua hàng.");
        openAuthModal("login");
        return;
    }

    if (!activeDetailProduct) {
        return;
    }

    const checkoutItem = { ...activeDetailProduct, quantity: detailQuantity };
    closeProductDetailModal();
    openCheckoutModal([checkoutItem], "direct");
}

document.addEventListener("DOMContentLoaded", () => {
    const categoryItems = document.querySelectorAll(".category-item");
    const productCards = document.querySelectorAll(".product-card");
    const navLinks = document.querySelectorAll(".nav-link");
    const homeLogo = document.getElementById("home-logo");
    const openLogin = document.getElementById("open-login");
    const openRegister = document.getElementById("open-register");
    const closeAuth = document.getElementById("close-auth");
    const switchAuthMode = document.getElementById("switch-auth-mode");
    const authModal = document.getElementById("auth-modal");
    const authForm = document.getElementById("auth-form");
    const authName = document.getElementById("auth-name");
    const authEmail = document.getElementById("auth-email");
    const authPassword = document.getElementById("auth-password");
    const profileMenu = document.getElementById("profile-menu");
    const profileTrigger = document.getElementById("profile-trigger");
    const profileDropdown = document.getElementById("profile-dropdown");
    const openCart = document.getElementById("open-cart");
    const closeCartModalBtn = document.getElementById("close-cart-modal");
    const cartModal = document.getElementById("cart-modal");
    const cartSelectAll = document.getElementById("cart-select-all");
    const cartCheckoutBtn = document.getElementById("cart-checkout-btn");
    const logoutBtn = document.getElementById("logout-btn");
    const bannerProductBtn = document.querySelector(".banner .btn");
    const saleProductBtns = document.querySelectorAll(".sale-to-products");
    const detailModal = document.getElementById("product-detail-modal");
    const closeProductDetailBtn = document.getElementById("close-product-detail");
    const detailQtyMinus = document.getElementById("detail-qty-minus");
    const detailQtyPlus = document.getElementById("detail-qty-plus");
    const detailAddCartBtn = document.getElementById("detail-add-cart-btn");
    const detailBuyNowBtn = document.getElementById("detail-buy-now-btn");
    const checkoutModal = document.getElementById("checkout-modal");
    const closeCheckoutModalBtn = document.getElementById("close-checkout-modal");
    const placeOrderBtn = document.getElementById("place-order-btn");
    const contactForm = document.querySelector("#contact form");

    updateAuthUI();
    updateCartCount();
    setAuthMode("login");
    setPageView("home", false);
    initSaleCountdown();

    navLinks.forEach((link) => {
        link.addEventListener("click", (event) => {
            event.preventDefault();
            setPageView(link.dataset.view);
        });
    });

    if (homeLogo) {
        homeLogo.addEventListener("click", () => {
            setPageView("home");
        });
    }

    if (bannerProductBtn) {
        bannerProductBtn.addEventListener("click", (event) => {
            event.preventDefault();
            setPageView("products");
        });
    }

    saleProductBtns.forEach((button) => {
        button.addEventListener("click", (event) => {
            event.preventDefault();
            setPageView("products");
        });
    });

    openLogin.addEventListener("click", () => openAuthModal("login"));
    openRegister.addEventListener("click", () => openAuthModal("register"));
    closeAuth.addEventListener("click", closeAuthModal);

    logoutBtn.addEventListener("click", () => {
        clearCurrentUser();
        closeProfileDropdown();
        updateAuthUI();
    });

    switchAuthMode.addEventListener("click", () => {
        setAuthMode(authMode === "login" ? "register" : "login");
    });

    authModal.addEventListener("click", (event) => {
        if (event.target === authModal) {
            closeAuthModal();
        }
    });

    authForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const name = authName.value.trim();
        const email = authEmail.value.trim().toLowerCase();
        const password = authPassword.value;
        const users = getUsers();

        if (!email || !password) {
            alert("Vui lòng nhập đầy đủ email và mật khẩu.");
            return;
        }

        if (authMode === "register") {
            if (!name) {
                alert("Vui lòng nhập họ và tên.");
                return;
            }

            if (users.find((user) => user.email === email)) {
                alert("Email đã được đăng ký.");
                return;
            }

            const newUser = { name, email, password };
            users.push(newUser);
            saveUsers(users);
            setCurrentUser({ name: newUser.name, email: newUser.email });
            updateAuthUI();
            closeAuthModal();
            alert("Đăng ký thành công!");
            return;
        }

        const matchedUser = users.find(
            (user) => user.email === email && user.password === password
        );

        if (!matchedUser) {
            alert("Sai email hoặc mật khẩu.");
            return;
        }

        setCurrentUser({ name: matchedUser.name, email: matchedUser.email });
        updateAuthUI();
        closeAuthModal();
        alert("Đăng nhập thành công!");
    });

    profileTrigger.addEventListener("click", (event) => {
        event.stopPropagation();
        profileDropdown.classList.toggle("hidden");
    });

    profileMenu.addEventListener("click", (event) => {
        event.stopPropagation();
    });

    document.addEventListener("click", () => {
        closeProfileDropdown();
    });

    openCart.addEventListener("click", () => {
        closeProfileDropdown();
        openCartModal();
    });

    closeCartModalBtn.addEventListener("click", closeCartModal);

    cartModal.addEventListener("click", (event) => {
        if (event.target === cartModal) {
            closeCartModal();
        }
    });

    cartSelectAll.addEventListener("change", () => {
        toggleSelectAllInCart(cartSelectAll.checked);
    });

    cartCheckoutBtn.addEventListener("click", checkoutFromCart);

    closeCheckoutModalBtn.addEventListener("click", closeCheckoutModal);

    checkoutModal.addEventListener("click", (event) => {
        if (event.target === checkoutModal) {
            closeCheckoutModal();
        }
    });

    placeOrderBtn.addEventListener("click", placeOrder);

    if (contactForm) {
        contactForm.addEventListener("submit", (event) => {
            event.preventDefault();
            contactForm.reset();
            alert("Gửi liên hệ thành công! Shop sẽ phản hồi bạn sớm nhất.");
        });
    }

    categoryItems.forEach((item) => {
        item.addEventListener("click", () => {
            const selectedBrand = item.dataset.brand;
            const isActive = item.classList.contains("active");

            categoryItems.forEach((category) => category.classList.remove("active"));

            if (isActive) {
                productCards.forEach((card) => card.classList.remove("hidden"));
                return;
            }

            item.classList.add("active");
            productCards.forEach((card) => {
                card.classList.toggle("hidden", card.dataset.brand !== selectedBrand);
            });
        });
    });

    productCards.forEach((card) => {
        card.addEventListener("click", (event) => {
            if (event.target.closest("button")) {
                return;
            }
            openProductDetailByCard(card);
        });
    });

    closeProductDetailBtn.addEventListener("click", closeProductDetailModal);

    detailModal.addEventListener("click", (event) => {
        if (event.target === detailModal) {
            closeProductDetailModal();
        }
    });

    detailQtyMinus.addEventListener("click", () => {
        updateDetailQuantity(detailQuantity - 1);
    });

    detailQtyPlus.addEventListener("click", () => {
        updateDetailQuantity(detailQuantity + 1);
    });

    detailAddCartBtn.addEventListener("click", detailAddToCart);
    detailBuyNowBtn.addEventListener("click", detailBuyNow);
});
