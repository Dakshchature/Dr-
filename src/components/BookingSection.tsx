import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { signInWithPopup, type User } from 'firebase/auth';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Lock,
  LogIn,
  Printer,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { CONSULTATION_TIERS, DAILY_TIME_SLOTS } from '../data/studioData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type { BookedSlot, BookingRecord, ConsultationTierId } from '../types';

interface BookingSectionProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  initialNote?: string;
}

function getUpcomingDates(count = 14): { iso: string; label: string; dayName: string }[] {
  const days: { iso: string; label: string; dayName: string }[] = [];
  const base = new Date();
  for (let i = 1; i <= count; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    days.push({ iso, label, dayName });
  }
  return days;
}

function buildSlotKey(dateIso: string, timeSlot: string): string {
  return `${dateIso}_${timeSlot.replace(/[^a-zA-Z0-9]/g, '')}`;
}

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

export function BookingSection({
  user,
  authReady,
  isAdmin,
  initialNote,
}: BookingSectionProps) {
  const upcomingDates = useMemo(() => getUpcomingDates(14), []);

  const [selectedTierId, setSelectedTierId] = useState<ConsultationTierId>('space-audit');
  const [selectedDate, setSelectedDate] = useState<string>(upcomingDates[0]?.iso ?? '2026-12-15');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [reservedSlots, setReservedSlots] = useState<BookedSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Client Details
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [projectAddress, setProjectAddress] = useState('');
  const [projectNotes, setProjectNotes] = useState('');

  // Checkout Gateway State
  const [checkoutStep, setCheckoutStep] = useState<'details' | 'payment' | 'receipt'>('details');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'upi'>('card');
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [upiId, setUpiId] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);

  const [latestReceipt, setLatestReceipt] = useState<BookingRecord | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Client / Admin Bookings List
  const [myBookings, setMyBookings] = useState<BookingRecord[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);

  const activeTier =
    CONSULTATION_TIERS.find((t) => t.id === selectedTierId) ?? CONSULTATION_TIERS[0];

  useEffect(() => {
    if (user) {
      if (!clientName && user.displayName) setClientName(user.displayName);
      if (!clientEmail && user.email) setClientEmail(user.email);
      if (!cardHolder && user.displayName) setCardHolder(user.displayName);
    }
  }, [user, clientName, clientEmail, cardHolder]);

  useEffect(() => {
    if (initialNote) {
      setProjectNotes(`Reference inspiration: ${initialNote}`);
    }
  }, [initialNote]);

  const fetchSlotsForDate = useCallback(async (dateIso: string) => {
    setLoadingSlots(true);
    try {
      const q = query(
        collection(db, 'booked_slots'),
        where('date', '==', dateIso),
        limit(20),
      );
      const snap = await getDocs(q);
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<BookedSlot, 'id'>),
      }));
      setReservedSlots(items.filter((s) => s.status === 'reserved'));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'booked_slots');
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    fetchSlotsForDate(selectedDate);
  }, [selectedDate, fetchSlotsForDate]);

  const fetchMyBookings = useCallback(async () => {
    if (!authReady || !user) {
      setMyBookings([]);
      return;
    }
    setLoadingBookings(true);
    try {
      const q = isAdmin
        ? query(collection(db, 'bookings'), orderBy('createdAt', 'desc'), limit(25))
        : query(
            collection(db, 'bookings'),
            where('ownerId', '==', user.uid),
            limit(25),
          );
      const snap = await getDocs(q);
      const rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<BookingRecord, 'id'>),
      }));
      setMyBookings(rows);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'bookings');
    } finally {
      setLoadingBookings(false);
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    fetchMyBookings();
  }, [fetchMyBookings]);

  const reservedTimesSet = useMemo(
    () => new Set(reservedSlots.map((s) => s.timeSlot)),
    [reservedSlots],
  );

  const handleProceedToPayment = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedTimeSlot) {
      setErrorMsg('Please select an available consultation time slot.');
      return;
    }
    if (reservedTimesSet.has(selectedTimeSlot)) {
      setErrorMsg('That time slot was just reserved. Please select another time.');
      return;
    }
    if (clientName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim())) {
      setErrorMsg('Please enter a valid contact email.');
      return;
    }
    if (clientPhone.trim().length < 7) {
      setErrorMsg('Please enter a valid contact phone number.');
      return;
    }
    if (projectAddress.trim().length < 3) {
      setErrorMsg('Please provide the project site address or city.');
      return;
    }

    setCheckoutStep('payment');
  };

  const handleSignInForCheckout = async () => {
    setErrorMsg('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google Sign-In failed.');
    }
  };

  const handleCompletePayment = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      setErrorMsg('Please sign in with Google above to finalize and save your booking.');
      return;
    }

    let paymentMask = '';
    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 12) {
        setErrorMsg('Enter a valid simulated card number (at least 12 digits).');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setErrorMsg('Enter card expiry as MM/YY.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvc.trim())) {
        setErrorMsg('Enter a valid 3 or 4 digit CVC.');
        return;
      }
      if (cardHolder.trim().length < 2) {
        setErrorMsg('Enter the cardholder name.');
        return;
      }
      paymentMask = `Card ending ${digits.slice(-4)}`;
    } else {
      if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(upiId.trim())) {
        setErrorMsg('Enter a valid UPI ID (e.g., arjun@okaxis).');
        return;
      }
      paymentMask = `UPI ${upiId.trim()}`;
    }

    setProcessingPayment(true);

    // Simulated gateway settlement pause for clear visual feedback
    await new Promise((resolve) => setTimeout(resolve, 650));

    const slotKey = buildSlotKey(selectedDate, selectedTimeSlot);
    const bookingRef = doc(collection(db, 'bookings'));
    const slotRef = doc(db, 'booked_slots', slotKey);
    const receiptNumber = `DRI-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    try {
      const batch = writeBatch(db);
      batch.set(bookingRef, {
        ownerId: user.uid,
        slotKey,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        clientPhone: clientPhone.trim(),
        projectAddress: projectAddress.trim(),
        projectNotes: projectNotes.trim(),
        tierId: activeTier.id,
        tierName: activeTier.name,
        amountUsd: activeTier.priceUsd,
        date: selectedDate,
        timeSlot: selectedTimeSlot,
        paymentMethod,
        paymentMask,
        receiptNumber,
        status: 'confirmed',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(slotRef, {
        date: selectedDate,
        timeSlot: selectedTimeSlot,
        tierId: activeTier.id,
        bookingId: bookingRef.id,
        status: 'reserved',
        createdAt: serverTimestamp(),
      });

      await batch.commit();

      const confirmedRecord: BookingRecord = {
        id: bookingRef.id,
        ownerId: user.uid,
        slotKey,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        clientPhone: clientPhone.trim(),
        projectAddress: projectAddress.trim(),
        projectNotes: projectNotes.trim(),
        tierId: activeTier.id,
        tierName: activeTier.name,
        amountUsd: activeTier.priceUsd,
        date: selectedDate,
        timeSlot: selectedTimeSlot,
        paymentMethod,
        paymentMask,
        receiptNumber,
        status: 'confirmed',
      };

      setLatestReceipt(confirmedRecord);
      setCheckoutStep('receipt');
      setSelectedTimeSlot('');
      await Promise.all([fetchSlotsForDate(selectedDate), fetchMyBookings()]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('ALREADY_EXISTS') || msg.includes('PERMISSION_DENIED')) {
        setErrorMsg(
          'This slot may have just been reserved by another client. Please choose another slot.',
        );
        await fetchSlotsForDate(selectedDate);
      } else {
        handleFirestoreError(err, OperationType.WRITE, 'bookings');
      }
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleCancelBooking = async (booking: BookingRecord) => {
    if (!user) return;
    setErrorMsg('');
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'bookings', booking.id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      batch.delete(doc(db, 'booked_slots', booking.slotKey));
      await batch.commit();
      await Promise.all([fetchSlotsForDate(selectedDate), fetchMyBookings()]);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${booking.id}`);
    }
  };

  return (
    <section id="book-slot" className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <div className="pb-10 border-b border-white/[0.08] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4AF6A]">
            Consultation &amp; Payment Gateway
          </p>
          <h1 className="font-display text-4xl lg:text-5xl font-medium text-[#F4F2EE]">
            Reserve a studio consultation slot.
          </h1>
          <p className="text-sm lg:text-base text-[#A1A1AA]">
            Select your architectural package, lock a live studio slot, and settle your booking
            fee securely via simulated Card or UPI checkout with an instant receipt.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
          <ShieldCheck className="w-4 h-4 text-[#D4AF6A]" />
          <span>Simulated Payment Gateway · Real-Time Slot Locking</span>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">
          {errorMsg}
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left 8 Cols: Multi-step Booking & Gateway */}
        <div className="lg:col-span-8 space-y-8">
          {checkoutStep === 'details' && (
            <form onSubmit={handleProceedToPayment} className="space-y-8">
              {/* 1. Consultation Tier */}
              <div className="space-y-4">
                <h2 className="font-display text-2xl text-[#F4F2EE]">
                  01. Select Consultation Package
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {CONSULTATION_TIERS.map((tier) => {
                    const selected = tier.id === selectedTierId;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setSelectedTierId(tier.id)}
                        className={`text-left p-5 rounded-2xl border transition-colors flex flex-col justify-between gap-4 cursor-pointer ${
                          selected
                            ? 'bg-[#18181D] border-[#D4AF6A]'
                            : 'bg-[#141418] border-white/[0.08] hover:border-white/25'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs text-[#D4AF6A] tabular-nums">
                              {tier.duration}
                            </span>
                            <span className="font-mono text-lg font-medium text-[#F4F2EE] tabular-nums">
                              ₹{tier.priceUsd.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <h3 className="font-display text-xl text-[#F4F2EE]">{tier.name}</h3>
                          <p className="text-xs text-[#A1A1AA] leading-relaxed">{tier.summary}</p>
                        </div>
                        <p className="pt-3 border-t border-white/[0.06] text-xs text-[#F4F2EE]/80">
                          {tier.deliverable}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Date & Time Slot Grid */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl text-[#F4F2EE]">
                    02. Choose Date &amp; Time Slot
                  </h2>
                  <span className="text-xs text-[#A1A1AA] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#D4AF6A]" />
                    <span>IST / Studio Local Hours</span>
                  </span>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {upcomingDates.map((d) => {
                    const isSelected = d.iso === selectedDate;
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => {
                          setSelectedDate(d.iso);
                          setSelectedTimeSlot('');
                        }}
                        className={`py-2.5 px-2 rounded-xl border text-center transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#D4AF6A] border-[#D4AF6A] text-[#0A0A0C]'
                            : 'bg-[#141418] border-white/[0.08] text-[#F4F2EE] hover:border-white/25'
                        }`}
                      >
                        <p
                          className={`text-[11px] ${
                            isSelected ? 'text-[#0A0A0C]/80' : 'text-[#A1A1AA]'
                          }`}
                        >
                          {d.dayName}
                        </p>
                        <p className="font-mono text-xs font-medium mt-0.5 tabular-nums">
                          {d.label}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2.5">
                    <p className="text-xs text-[#A1A1AA] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#D4AF6A]" />
                      <span>Available Slots for {selectedDate}</span>
                    </p>
                    {loadingSlots && (
                      <span className="text-xs text-[#A1A1AA]">Checking availability...</span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {DAILY_TIME_SLOTS.map((slot) => {
                      const isTaken = reservedTimesSet.has(slot);
                      const isSelected = selectedTimeSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isTaken}
                          onClick={() => setSelectedTimeSlot(slot)}
                          className={`py-3 px-3 rounded-xl border font-mono text-xs tabular-nums transition-colors ${
                            isTaken
                              ? 'bg-[#101014] border-white/[0.04] text-[#A1A1AA]/35 line-through cursor-not-allowed'
                              : isSelected
                                ? 'bg-[#D4AF6A] border-[#D4AF6A] text-[#0A0A0C] font-semibold cursor-pointer'
                                : 'bg-[#141418] border-white/[0.08] text-[#F4F2EE] hover:border-[#D4AF6A]/60 cursor-pointer'
                          }`}
                        >
                          {isTaken ? `${slot} · Booked` : slot}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. Client & Site Details */}
              <div className="space-y-4">
                <h2 className="font-display text-2xl text-[#F4F2EE]">
                  03. Client &amp; Project Brief
                </h2>
                <div className="p-6 bg-[#141418] border border-white/[0.08] rounded-2xl space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-[#A1A1AA] mb-1.5">Full Name</label>
                      <input
                        type="text"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="e.g., Aarav Mehta"
                        required
                        className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A1A1AA] mb-1.5">Email Address</label>
                      <input
                        type="email"
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        placeholder="aarav@domain.com"
                        required
                        className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-[#A1A1AA] mb-1.5">Phone Number</label>
                      <input
                        type="tel"
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        placeholder="+91 98200 12345"
                        required
                        className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A1A1AA] mb-1.5">
                        Property Location / Address
                      </label>
                      <input
                        type="text"
                        value={projectAddress}
                        onChange={(e) => setProjectAddress(e.target.value)}
                        placeholder="e.g., Indiranagar 100ft Road, Bengaluru"
                        required
                        className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#A1A1AA] mb-1.5">
                      Spatial Scope &amp; Aesthetic Notes
                    </label>
                    <textarea
                      rows={3}
                      value={projectNotes}
                      onChange={(e) => setProjectNotes(e.target.value)}
                      placeholder="Square footage, target timeline, preferred materials or rooms..."
                      className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto px-8 py-3.5 text-sm font-semibold bg-[#D4AF6A] text-[#0A0A0C] rounded-lg hover:bg-[#E2C185] transition-colors cursor-pointer"
              >
                Continue to Payment Gateway
              </button>
            </form>
          )}

          {checkoutStep === 'payment' && (
            <form
              onSubmit={handleCompletePayment}
              className="p-6 lg:p-8 bg-[#141418] border border-white/[0.08] rounded-2xl space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-[#D4AF6A]">
                    Simulated Payment Gateway
                  </p>
                  <h2 className="font-display text-3xl text-[#F4F2EE] mt-1">
                    Settle Consultation Fee
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutStep('details')}
                  className="text-xs text-[#A1A1AA] hover:text-[#F4F2EE] underline underline-offset-4 cursor-pointer"
                >
                  Edit Slot &amp; Brief
                </button>
              </div>

              {!user && (
                <div className="p-4 rounded-xl bg-[#18181D] border border-[#D4AF6A]/40 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#F4F2EE]">
                      Verify your client identity to save your receipt
                    </p>
                    <p className="text-xs text-[#A1A1AA]">
                      Google Sign-In ensures your booking slot and receipt stay private.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignInForCheckout}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#D4AF6A] text-[#0A0A0C] rounded-lg hover:bg-[#E2C185] cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Continue with Google</span>
                  </button>
                </div>
              )}

              {/* Payment Tabs: Card | UPI */}
              <div className="inline-flex p-1 bg-[#18181D] border border-white/[0.08] rounded-xl">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    paymentMethod === 'card'
                      ? 'bg-[#D4AF6A] text-[#0A0A0C]'
                      : 'text-[#A1A1AA] hover:text-[#F4F2EE]'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Credit / Debit Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('upi')}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    paymentMethod === 'upi'
                      ? 'bg-[#D4AF6A] text-[#0A0A0C]'
                      : 'text-[#A1A1AA] hover:text-[#F4F2EE]'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>UPI Instant Pay</span>
                </button>
              </div>

              {paymentMethod === 'card' ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-[#A1A1AA] mb-1.5">Cardholder Name</label>
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder="Name on card"
                      required
                      className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A1A1AA] mb-1.5">Card Number</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                      placeholder="4242 4242 4242 4242"
                      required
                      className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-[#A1A1AA] mb-1.5">Expiry (MM/YY)</label>
                      <input
                        type="text"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => {
                          let val = e.target.value.replace(/[^\d/]/g, '');
                          if (val.length === 2 && !val.includes('/') && cardExpiry.length === 1) {
                            val = `${val}/`;
                          }
                          setCardExpiry(val);
                        }}
                        placeholder="08/29"
                        required
                        className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A1A1AA] mb-1.5">Security CVC</label>
                      <input
                        type="password"
                        maxLength={4}
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, ''))}
                        placeholder="424"
                        required
                        className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                  <div className="sm:col-span-7 space-y-3">
                    <label className="block text-xs text-[#A1A1AA]">Enter UPI Handle</label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="aaravmehta@okaxis"
                      required
                      className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#18181D] border border-white/10 rounded-lg text-[#F4F2EE] focus:outline-none focus:border-[#D4AF6A]"
                    />
                    <p className="text-xs text-[#A1A1AA]">
                      Simulated UPI verification processes immediately and issues a studio booking
                      receipt without external banking charges.
                    </p>
                  </div>
                  <div className="sm:col-span-5 flex flex-col items-center justify-center p-4 rounded-xl bg-[#F4F2EE] text-[#0A0A0C]">
                    <svg viewBox="0 0 80 80" className="w-24 h-24" aria-label="Simulated UPI QR">
                      <rect x="4" y="4" width="22" height="22" fill="none" stroke="#0A0A0C" strokeWidth="4" />
                      <rect x="10" y="10" width="10" height="10" fill="#0A0A0C" />
                      <rect x="54" y="4" width="22" height="22" fill="none" stroke="#0A0A0C" strokeWidth="4" />
                      <rect x="60" y="10" width="10" height="10" fill="#0A0A0C" />
                      <rect x="4" y="54" width="22" height="22" fill="none" stroke="#0A0A0C" strokeWidth="4" />
                      <rect x="10" y="60" width="10" height="10" fill="#0A0A0C" />
                      <rect x="34" y="12" width="6" height="6" fill="#0A0A0C" />
                      <rect x="34" y="28" width="12" height="6" fill="#0A0A0C" />
                      <rect x="42" y="42" width="14" height="14" fill="#0A0A0C" />
                      <rect x="62" y="40" width="10" height="10" fill="#0A0A0C" />
                      <rect x="34" y="62" width="16" height="8" fill="#0A0A0C" />
                      <rect x="58" y="60" width="14" height="12" fill="#0A0A0C" />
                    </svg>
                      <span className="font-mono text-[11px] font-semibold">
                        8123569994@okaxis
                      </span>
                  </div>
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-[#A1A1AA] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#D4AF6A]" />
                  <span>Simulated Studio Checkout · Zero real card charge</span>
                </p>
                <button
                  type="submit"
                  disabled={processingPayment || !user}
                  className="px-7 py-3.5 text-sm font-semibold bg-[#D4AF6A] text-[#0A0A0C] rounded-lg hover:bg-[#E2C185] disabled:opacity-45 cursor-pointer"
                >
                  {processingPayment
                    ? 'Authorizing Payment...'
                    : `Pay ₹${activeTier.priceUsd.toLocaleString('en-IN')} & Confirm Slot`}
                </button>
              </div>
            </form>
          )}

          {checkoutStep === 'receipt' && latestReceipt && (
            <div className="p-6 lg:p-8 bg-[#141418] border border-[#D4AF6A]/45 rounded-2xl space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-white/[0.08]">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Payment Authorized &amp; Consultation Locked</span>
                  </div>
                  <h2 className="font-display text-3xl text-[#F4F2EE]">
                    Instant Booking Receipt
                  </h2>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#A1A1AA]">Reference Code</p>
                  <p className="font-mono text-lg text-[#D4AF6A] tabular-nums">
                    {latestReceipt.receiptNumber}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-[#18181D] border border-white/[0.06] space-y-1">
                  <p className="text-xs text-[#A1A1AA]">Client &amp; Site</p>
                  <p className="font-medium text-[#F4F2EE]">{latestReceipt.clientName}</p>
                  <p className="text-xs text-[#A1A1AA]">{latestReceipt.clientEmail}</p>
                  <p className="text-xs text-[#A1A1AA]">{latestReceipt.projectAddress}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#18181D] border border-white/[0.06] space-y-1">
                  <p className="text-xs text-[#A1A1AA]">Scheduled Slot</p>
                  <p className="font-medium text-[#F4F2EE]">{latestReceipt.tierName}</p>
                  <p className="font-mono text-xs text-[#D4AF6A] tabular-nums">
                    {latestReceipt.date} · {latestReceipt.timeSlot}
                  </p>
                  <p className="text-xs text-[#A1A1AA]">
                    Settled via {latestReceipt.paymentMask} ·{' '}
                    <span className="font-mono tabular-nums text-[#F4F2EE]">
                      ₹{latestReceipt.amountUsd.toLocaleString('en-IN')}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(latestReceipt.receiptNumber);
                    setCopiedReceipt(true);
                    setTimeout(() => setCopiedReceipt(false), 2000);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-white/15 rounded-lg text-[#F4F2EE] hover:border-[#D4AF6A] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-[#D4AF6A]" />
                  <span>{copiedReceipt ? 'Copied Reference' : 'Copy Receipt ID'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-white/15 rounded-lg text-[#F4F2EE] hover:border-[#D4AF6A] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#D4AF6A]" />
                  <span>Print Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLatestReceipt(null);
                    setCheckoutStep('details');
                  }}
                  className="px-5 py-2.5 text-xs font-semibold bg-[#D4AF6A] text-[#0A0A0C] rounded-lg hover:bg-[#E2C185] cursor-pointer"
                >
                  Book Another Consultation
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right 4 Cols: Booking Summary + Saved Bookings */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="p-6 bg-[#141418] border border-white/[0.08] rounded-2xl space-y-4">
            <p className="text-xs uppercase tracking-[0.18em] text-[#D4AF6A]">
              Consultation Summary
            </p>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-[#A1A1AA]">Package</span>
                <span className="font-medium text-[#F4F2EE] text-right">{activeTier.name}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#A1A1AA]">Duration</span>
                <span className="font-mono text-[#F4F2EE] tabular-nums">
                  {activeTier.duration}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#A1A1AA]">Date</span>
                <span className="font-mono text-[#F4F2EE] tabular-nums">{selectedDate}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#A1A1AA]">Slot</span>
                <span className="font-mono text-[#D4AF6A] tabular-nums">
                  {selectedTimeSlot || 'Select a time'}
                </span>
              </div>
            </div>
            <div className="pt-4 border-t border-white/[0.08] flex items-baseline justify-between">
              <span className="text-xs text-[#A1A1AA]">Consultation Retainer</span>
              <span className="font-mono text-2xl font-semibold text-[#F4F2EE] tabular-nums">
                ₹{activeTier.priceUsd.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="p-6 bg-[#141418] border border-white/[0.08] rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl text-[#F4F2EE]">
                {isAdmin ? 'Studio Booking Ledger' : 'Your Bookings'}
              </h3>
              {user && (
                <span className="font-mono text-xs text-[#A1A1AA] tabular-nums">
                  {myBookings.length}
                </span>
              )}
            </div>

            {!user ? (
              <div className="space-y-3">
                <p className="text-xs text-[#A1A1AA]">
                  Sign in with Google to view your past consultation receipts or manage reserved
                  slots.
                </p>
                <button
                  type="button"
                  onClick={handleSignInForCheckout}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-white/15 rounded-lg text-[#F4F2EE] hover:border-[#D4AF6A] cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#D4AF6A]" />
                  <span>Sign in with Google</span>
                </button>
              </div>
            ) : loadingBookings ? (
              <p className="text-xs text-[#A1A1AA]">Loading studio bookings...</p>
            ) : myBookings.length === 0 ? (
              <p className="text-xs text-[#A1A1AA]">No consultations booked under this account yet.</p>
            ) : (
              <div className="space-y-3">
                {myBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="p-3.5 rounded-xl bg-[#18181D] border border-white/[0.06] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-[#D4AF6A] tabular-nums">
                        {booking.receiptNumber}
                      </span>
                      <span
                        className={`text-xs capitalize ${
                          booking.status === 'cancelled'
                            ? 'text-[#A1A1AA]'
                            : 'text-emerald-300'
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#F4F2EE]">{booking.tierName}</p>
                    <p className="font-mono text-xs text-[#A1A1AA] tabular-nums">
                      {booking.date} · {booking.timeSlot} · ₹
                      {booking.amountUsd.toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs text-[#A1A1AA] truncate">{booking.paymentMask}</p>
                    {booking.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => handleCancelBooking(booking)}
                        className="mt-1 text-xs text-red-300 hover:text-red-200 underline underline-offset-4 cursor-pointer"
                      >
                        Cancel &amp; Release Slot
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
