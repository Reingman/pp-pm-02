// Меню
const menuBtn = document.querySelector('.menu-saita');
const menuContent = document.querySelector('.click-menu');
if (menuBtn && menuContent) {
    menuBtn.addEventListener('click', function(e) {
        e.preventDefault();
        menuContent.classList.toggle('active');
    });
    document.addEventListener('click', function(e) {
        if (!menuBtn.contains(e.target) && !menuContent.contains(e.target)) {
            menuContent.classList.remove('active');
        }
    });
}

function showError(input, message) {
    clearError(input);
    input.classList.add('input-error');
    const errorEl = document.createElement('div');
    errorEl.className = 'error-message';
    const target = input.closest('.form-group') || input.closest('.check-label') || input.parentNode;
    target.appendChild(errorEl);
    errorEl.textContent = message;
}
function clearError(input) {
    input.classList.remove('input-error');
    const target = input.closest('.form-group') || input.closest('.check-label') || input.parentNode;
    const existing = target.querySelector('.error-message');
    if (existing) existing.remove();
}
function clearAllErrors(form) {
    form.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
    form.querySelectorAll('.error-message').forEach(el => el.remove());
}

function validatePhone(value) {
    return value.replace(/\D/g, '').length === 11;
}
function validateEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
function validatePolicy(value) {
    return value.replace(/\D/g, '').length === 16;
}
function validatePassword(value) {
    return value.length >= 6;
}
function validateRequired(value) {
    return value.trim().length > 0;
}

function checkField(field) {
    const input = document.getElementById(field.id);
    if (!input) return true;
    const value = input.value;
    if (field.required && !validateRequired(value)) {
        showError(input, `Поле "${field.name}" обязательно для заполнения`);
        return false;
    }
    if (field.validator && value.trim().length > 0 && !field.validator(value)) {
        showError(input, field.errorMsg);
        return false;
    }
    return true;
}

// авторизация
function validateAuthForm(form) {
    clearAllErrors(form);
    let isValid = true;
    const login = document.getElementById('auth-log');
    const password = document.getElementById('auth-password');
    
    if (!validateRequired(login.value)) {
        showError(login, 'Введите email или телефон');
        isValid = false;
    } else {
        if (login.value.includes('@')) {
            if (!validateEmail(login.value)) {
                showError(login, 'Некорректный формат email');
                isValid = false;
            }
        } else {
            if (!validatePhone(login.value)) {
                showError(login, 'Телефон должен содержать 11 цифр');
                isValid = false;
            }
        }
    }
    if (!validateRequired(password.value)) {
        showError(password, 'Введите пароль');
        isValid = false;
    }
    return isValid;
}

// форм рег
function validateRegForm(form) {
    clearAllErrors(form);
    let isValid = true;
    const fields = [
        { id: 'fam', name: 'Фамилия', required: true },
        { id: 'f-name', name: 'Имя', required: true },
        { id: 'otch', name: 'Отчество', required: false },
        { id: 'phone', name: 'Телефон', required: true, validator: validatePhone, errorMsg: 'Телефон должен содержать 11 цифр' },
        { id: 'email', name: 'Email', required: true, validator: validateEmail, errorMsg: 'Некорректный email' },
        { id: 'polis', name: 'Полис ОМС', required: true, validator: validatePolicy, errorMsg: 'Полис ОМС должен содержать 16 цифр' },
        { id: 'reg-password', name: 'Пароль', required: true, validator: validatePassword, errorMsg: 'Пароль должен быть не менее 6 символов' }
    ];
    fields.forEach(field => { if (!checkField(field)) isValid = false; });
    return isValid;
}

function validateAppealForm(form) {
    clearAllErrors(form);
    let isValid = true;
    const fields = [
        { id: 'app-fam', name: 'Фамилия', required: true },
        { id: 'app-f-name', name: 'Имя', required: true },
        { id: 'app-otch', name: 'Отчество', required: true },
        { id: 'app-phone', name: 'Телефон', required: true, validator: validatePhone, errorMsg: 'Телефон должен содержать 11 цифр' },
        { id: 'app-email', name: 'Email', required: true, validator: validateEmail, errorMsg: 'Некорректный email' },
        { id: 'app-polis', name: 'Полис ОМС', required: true, validator: validatePolicy, errorMsg: 'Полис ОМС должен содержать 16 цифр' },
        { id: 'app-region', name: 'Субъект РФ', required: true },
        { id: 'app-address', name: 'Адрес регистрации', required: false },
        { id: 'app-medorg', name: 'Медицинская организация', required: true },
        { id: 'app-doctor', name: 'ФИО врача', required: false },
        { id: 'app-date', name: 'Дата приёма', required: true },
        { id: 'app-help-type', name: 'Вид помощи', required: false },
        { id: 'app-category', name: 'Категория обращения', required: true },
        { id: 'app-text', name: 'Суть обращения', required: true }
    ];
    fields.forEach(field => { if (!checkField(field)) isValid = false; });
    
    const responseMethod = form.querySelector('input[name="app-response-method"]:checked');
    if (!responseMethod) {
        const firstRadio = form.querySelector('input[name="app-response-method"]');
        if (firstRadio) { showError(firstRadio, 'Выберите способ получения ответа'); isValid = false; }
    }
    const consentPd = document.getElementById('app-consent-pd');
    const consentTruth = document.getElementById('app-consent-truth');
    if (consentPd && !consentPd.checked) { showError(consentPd, 'Необходимо дать согласие на обработку персональных данных'); isValid = false; }
    if (consentTruth && !consentTruth.checked) { showError(consentTruth, 'Необходимо подтвердить достоверность сведений'); isValid = false; }
    return isValid;
}

async function loadUserData() {
    try {
        const res = await fetch('/api/me');
        const data = await res.json();
        if (data.success && data.user) {
            document.getElementById('app-fam').value = data.user.familia || '';
            document.getElementById('app-f-name').value = data.user.name || '';
            document.getElementById('app-otch').value = data.user.otchestvo || '';
            document.getElementById('app-phone').value = data.user.phone || '';
            document.getElementById('app-email').value = data.user.email || '';
            document.getElementById('app-polis').value = data.user.polis || '';
            
            ['app-fam', 'app-f-name', 'app-otch', 'app-phone', 'app-email', 'app-polis'].forEach(id => {
                const el = document.getElementById(id);
            });
        }
    } catch (e) {}
}

// полис
async function checkPolicy() {
    const policyInput = document.getElementById('app-polis');

    const polis = policyInput.value.replace(/\D/g, '');
    if (polis.length !== 16) return;

    const fam = document.getElementById('app-fam').value.trim();
    const name = document.getElementById('app-f-name').value.trim();
    const phone = document.getElementById('app-phone').value.trim();
    const email = document.getElementById('app-email').value.trim();

    if (!fam || !name || !phone || !email) return;

    try {
        const res = await fetch(`/api/check-policy?polis=${polis}`);
        const data = await res.json();
        
        if (data.success) {
            alert('Этот полис уже зарегистрирован в системе. Пожалуйста, войдите в свой аккаунт.');
            window.location.href = '/login.html';
        } else {
            alert('Вы не зарегистрированы в нашей страховой компании. Пожалуйста, зарегистрируйтесь.');
            window.location.href = '/login.html';
        }
    } catch (e) {}
}

// регистрация
async function submitRegister(e) {
    e.preventDefault();
    if (!validateRegForm(e.target)) return;
    const formData = {
        familia: document.getElementById('fam').value,
        name: document.getElementById('f-name').value,
        otchestvo: document.getElementById('otch').value,
        phone: document.getElementById('phone').value,
        email: document.getElementById('email').value,
        polis: document.getElementById('polis').value,
        password: document.getElementById('reg-password').value
    };
    try {
        const res = await fetch('/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) });
        const data = await res.json();
        if (data.success) { alert('Регистрация успешна! Теперь войдите в систему.'); window.location.href = '/login.html'; } 
        else { alert('Ошибка: ' + data.message); }
    } catch (error) { alert('Ошибка сети'); }
}

// авторизация
async function submitAuth(e) {
    e.preventDefault();
    if (!validateAuthForm(e.target)) return;
    const formData = { login: document.getElementById('auth-log').value, password: document.getElementById('auth-password').value };
    try {
        const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) });
        const data = await res.json();
        if (data.success) { alert('Вход выполнен!'); window.location.href = '/obrshenie.html'; } 
        else { alert('Ошибка: ' + data.message); }
    } catch (error) { alert('Ошибка сети'); }
}

// отр обращ
async function submitAppeal(e) {
    e.preventDefault();
    if (!validateAppealForm(e.target)) return;
    const formData = {
        familia: document.getElementById('app-fam').value,
        name: document.getElementById('app-f-name').value,
        otchestvo: document.getElementById('app-otch').value,
        phone: document.getElementById('app-phone').value,
        email: document.getElementById('app-email').value,
        polis: document.getElementById('app-polis').value,
        region: document.getElementById('app-region').value,
        address: document.getElementById('app-address').value,
        medorg: document.getElementById('app-medorg').value,
        doctor: document.getElementById('app-doctor').value,
        date_pr: document.getElementById('app-date').value,
        help_type: document.getElementById('app-help-type').value,
        category: document.getElementById('app-category').value,
        text_ob: document.getElementById('app-text').value,
        metod_otveta: document.querySelector('input[name="app-response-method"]:checked')?.value
    };
    try {
        const res = await fetch('/api/appeal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) });
        const data = await res.json();
        if (data.success) { 
            alert('Обращение успешно отправлено!'); 
            window.location.href = '/'; 
        } 

        else { 
            alert('Ошибка: ' + data.message); 
            if (data.message.includes('авторизация') || data.message.includes('Сессия')) window.location.href = '/login.html'; 
        }
    } catch (error) { alert('Ошибка сети'); }
}

// выход
async function checkAuthAndUpdateLink() {
    try {
        const res = await fetch('/api/me');
        const data = await res.json();
        const authLink = document.getElementById('auth-link');
        if (!authLink) return;
        if (data.success && data.user) {
            authLink.textContent = 'Выйти';
            authLink.href = '#';
            authLink.style.color = '#00935f';
            authLink.onclick = async function(e) {
                e.preventDefault();
                if (confirm('Вы уверены, что хотите выйти?')) {
                    await fetch('/api/logout');
                    window.location.reload();
                }
            };
        } else {
            authLink.textContent = 'Авторизация или регистрация';
            authLink.href = 'login.html';
            authLink.style.color = '';
            authLink.onclick = null;
        }
    } catch (e) {}
}

async function redirectIfLoggedIn() {
    if (!document.getElementById('auth-form') && !document.getElementById('reg-form')) return;
    try {
        const res = await fetch('/api/me');
        const data = await res.json();
        if (data.success && data.user) window.location.href = '/obrshenie.html';
    } catch (e) {}
}

const fileInput = document.getElementById('app-files');
if (fileInput) {
    fileInput.addEventListener('change', function() {
        const label = this.closest('.file-upload-box').querySelector('.file-label b');
        if (this.files.length > 0) {
            const names = Array.from(this.files).map(f => f.name).join(', ');
            label.textContent = 'Выбрано: ' + names;
        } else {
            label.textContent = 'Прикрепить файлы';
        }
    });
}
document.addEventListener('DOMContentLoaded', () => {
    checkAuthAndUpdateLink();
    redirectIfLoggedIn();
    
    const appealForm = document.getElementById('appeal-form');
    if (appealForm) {
        loadUserData();
        const policyInput = document.getElementById('app-polis');
        if (policyInput) {
            policyInput.addEventListener('blur', checkPolicy);
            policyInput.addEventListener('input', function() {
                if (this.value.replace(/\D/g, '').length === 16) checkPolicy();
            });
        }
        appealForm.addEventListener('submit', submitAppeal);
    }
    
    const regForm = document.getElementById('reg-form');
    if (regForm) regForm.addEventListener('submit', submitRegister);
    
    const authForm = document.getElementById('auth-form');
    if (authForm) authForm.addEventListener('submit', submitAuth);
});