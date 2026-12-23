"use client";

import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useProfileQuery } from "@/hooks/APicalling";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  type BusinessOwner,
  type BusinessOwnerFilters,
  useBusinessOwners,
} from "@/hooks/use-business-owners";
import { useCreateConversation } from "@/hooks/use-messages";
import { useServiceCategories } from "@/hooks/use-service-categories";
import {
  useLocationCities,
  useLocationStates,
} from "@/hooks/use-location-options";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Clock3,
  LayoutGrid,
  List,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import BusinessSearchForm from "./business-search-form";
import NoBusinessResults from "./no-business-results";
import ReportBusinessModal from "./report-business-modal";
import { buildPublicServiceUrl } from "@/lib/public-username";

type ServicesSearchContainerProps = {
  initialSearchTerm?: string;
  initialBusinessName?: string;
  initialCategory?: string;
  initialServiceCategoryId?: string;
  initialState?: string;
  initialCity?: string;
};

type DraftFilters = {
  searchTerm: string;
  businessName: string;
  category: string;
  serviceCategoryId: string;
  minimumRating: string;
  state: string;
  city: string;
  listingType: "all" | "registered" | "referred";
  claimStatus: "" | "unclaimed" | "claimed";
};

type ViewMode = "list" | "grid";

type SelectedBusiness = {
  id: string;
  name: string;
};

const excludedStateNames = new Set([
  "armed forces pacific",
  "armed forces of the americas",
]);

const formatRelativeTime = (dateString: string) => {
  const date = new Date(dateString);
  const timestamp = date.getTime();

  if (Number.isNaN(timestamp)) return null;

  const secondsAgo = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));

  if (secondsAgo < 60) return "Just now";

  const intervals = [
    { seconds: 60 * 60 * 24 * 365, label: "year" },
    { seconds: 60 * 60 * 24 * 30, label: "month" },
    { seconds: 60 * 60 * 24, label: "day" },
    { seconds: 60 * 60, label: "hour" },
    { seconds: 60, label: "minute" },
  ];
  const interval = intervals.find(({ seconds }) => secondsAgo >= seconds);

  if (!interval) return "Just now";

  const value = Math.floor(secondsAgo / interval.seconds);
  return `${value} ${interval.label}${value === 1 ? "" : "s"} ago`;
};

const normalizeBusinessEmail = (business: BusinessOwner) =>
  (business.businessEmail ?? business.email)?.trim().toLowerCase();

type FilterLocationDropdownProps = {
  value: string;
  options: string[];
  placeholder: string;
  searchPlaceholder: string;
  emptyMessage: string;
  clearLabel?: string;
  disabled?: boolean;
  loading?: boolean;
  onChange: (value: string) => void;
};

const FilterLocationDropdown = ({
  value,
  options,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  clearLabel = "None",
  disabled = false,
  loading = false,
  onChange,
}: FilterLocationDropdownProps) => {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const filteredOptions = options.filter((option) =>
    option.toLowerCase().includes(searchTerm.trim().toLowerCase()),
  );

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setSearchTerm("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled || loading}
          aria-expanded={open}
          className="flex h-9 md:h-11 w-full items-center justify-between gap-2 rounded-[6px] border border-[#A7A7A7] bg-white px-3 text-left text-[12px] font-medium text-[#8A8F99] outline-none transition focus:ring-2 focus:ring-[#292D73]/20 disabled:cursor-not-allowed disabled:bg-[#F8FAFC]"
        >
          <span
            className="min-w-0 flex-1 truncate"
            title={value || placeholder}
          >
            {loading ? "Loading..." : value || placeholder}
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="z-[70] w-[min(260px,calc(100vw-2rem))] overflow-hidden rounded-md border border-[#E4E7EC] bg-white p-0 shadow-[0_14px_35px_rgba(41,45,115,0.16)]"
      >
        <div className="flex h-10 items-center border-b border-[#EAECF0] px-3">
          <Search className="h-4 w-4 shrink-0 text-[#4365D0]" />
          <input
            autoFocus
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder={searchPlaceholder}
            className="h-full min-w-0 flex-1 bg-transparent px-2 text-xs font-medium text-[#292D73] outline-none placeholder:text-[#98A2B3]"
          />
        </div>
        <div className="max-h-64 overflow-y-auto p-1.5">
          <button
            type="button"
            onClick={() => {
              onChange("");
              setOpen(false);
              setSearchTerm("");
            }}
            className="flex w-full items-center rounded-md px-2.5 py-2 text-left text-xs font-medium text-[#344054] transition hover:bg-[#F2F4F7] focus:bg-[#EEF2FF] focus:outline-none"
          >
            <Check
              className={`mr-2 h-3.5 w-3.5 shrink-0 text-[#4365D0] ${
                value === "" ? "opacity-100" : "opacity-0"
              }`}
            />
            {clearLabel}
          </button>

          {filteredOptions.length === 0 && searchTerm.trim() ? (
            <p className="px-3 py-5 text-center text-xs text-[#667085]">
              {emptyMessage}
            </p>
          ) : (
            filteredOptions.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                  setSearchTerm("");
                }}
                className="flex w-full items-start rounded-md px-2.5 py-2 text-left text-xs font-medium leading-5 text-[#344054] transition hover:bg-[#F2F4F7] focus:bg-[#EEF2FF] focus:outline-none"
              >
                <Check
                  className={`mr-2 mt-[3px] h-3.5 w-3.5 shrink-0 text-[#4365D0] ${
                    value === option ? "opacity-100" : "opacity-0"
                  }`}
                />
                <span className="min-w-0 whitespace-normal break-words">
                  {option}
                </span>
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

const BusinessCardsSkeleton = () => (
  <div
    className="grid grid-cols-1 gap-4 xl:grid-cols-2"
    aria-label="Loading businesses"
  >
    {Array.from({ length: 4 }).map((_, index) => (
      <div
        key={index}
        className="rounded-[8px] bg-white p-4 shadow-[0_6px_18px_rgba(30,45,75,0.12)] ring-1 ring-[#E8ECF2]"
      >
        <div className="flex gap-3">
          <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
        <Skeleton className="mt-4 h-4 w-40" />
        <Skeleton className="mt-3 h-4 w-3/4" />
        <Skeleton className="mt-3 h-10 w-full" />
        <div className="mt-4 flex gap-2">
          <Skeleton className="h-9 flex-1" />
          <Skeleton className="h-9 flex-1" />
          <Skeleton className="h-9 w-9" />
        </div>
      </div>
    ))}
  </div>
);

function ReferralBusinessCard({
  business,
  viewMode,
}: {
  business: BusinessOwner;
  viewMode: ViewMode;
}) {
  const isListView = viewMode === "list";
  const rating = Number(business.rating || 0);
  const locationLabel =
    [business.city, business.state].filter(Boolean).join(", ") ||
    business.address ||
    business.serviceArea;

  const fullLocation =
    [
      business.address,
      [business.city, business.state].filter(Boolean).join(", "),
      business.country,
    ]
      .filter(Boolean)
      .join(", ") ||
    business.serviceArea ||
    locationLabel;

  const referrerProfileHref =
    business.referredBy?.profileUrl ||
    (business.referredBy?.username
      ? `/${encodeURIComponent(business.referredBy.username)}`
      : business.referredBy?.id
        ? `/services/businesses/${encodeURIComponent(business.referredBy.id)}`
        : undefined);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-[0_6px_18px_rgba(30,45,75,0.1)] transition duration-300 hover:-translate-y-0.5 hover:border-[#B9C9DC] hover:shadow-[0_12px_30px_rgba(30,45,75,0.15)]">
      <div
        className={`flex flex-1 ${
          isListView
            ? "flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6"
            : "flex-col"
        }`}
      >
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <div
            className={`relative shrink-0 overflow-hidden rounded-2xl border border-white bg-[linear-gradient(145deg,#F7F9FF_0%,#E9F2F4_100%)] shadow-[0_7px_18px_rgba(41,46,120,0.13)] ring-1 ring-[#DDE5F0] ${
              isListView ? "h-14 w-14 sm:h-[72px] sm:w-[72px]" : "h-14 w-14"
            }`}
          >
            <Image
              src={business.image || "/assets/images/no-image.jpg"}
              alt={`${business.businessName} image`}
              fill
              sizes={isListView ? "(min-width: 640px) 72px, 56px" : "56px"}
              className="object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <TooltipProvider delayDuration={150}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link
                      href={business.profileUrl}
                      className="truncate text-base font-extrabold leading-tight text-[#292D73] transition-colors hover:text-[#1E235E] hover:underline sm:text-[17px]"
                    >
                      {business.businessName}
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    align="start"
                    sideOffset={6}
                    showArrow
                    className="max-w-xs rounded-md bg-[#1E235E] px-3 py-1.5 text-xs font-semibold text-white shadow-lg"
                    arrowClassName="fill-[#1E235E]"
                  >
                    <span>{business.businessName}</span>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <span className="rounded-full bg-[#E6F3F2] px-2.5 py-1 text-[10px] font-semibold leading-none text-[#426078]">
                {business.category || "Local service"}
              </span>

              <div
                className="flex items-center gap-1 text-[11px] font-bold text-[#292E78]"
                aria-label={`${rating} out of 5 stars`}
              >
                <Star className="h-3.5 w-3.5 fill-[#FFB800] text-[#FFB800]" />
                <span>{rating.toFixed(1)}</span>
                {business.totalReviews ? (
                  <span className="font-normal text-[#667085]">
                    ({business.totalReviews})
                  </span>
                ) : null}
              </div>

              {locationLabel && (
                <TooltipProvider delayDuration={150}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex cursor-default items-center gap-1 text-[11px] text-[#667085]">
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0 text-[#98A2B3]"
                          aria-hidden="true"
                        />
                        <span className="max-w-[130px] truncate sm:max-w-xs">
                          {locationLabel}
                        </span>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent
                      side="top"
                      align="center"
                      sideOffset={6}
                      showArrow
                      className="max-w-xs rounded-md bg-[#1E235E] px-3 py-1.5 text-xs text-white shadow-lg"
                      arrowClassName="fill-[#1E235E]"
                    >
                      <span>{fullLocation}</span>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>

            {business.review ? (
              <TooltipProvider delayDuration={150}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <p className="mt-3 cursor-default line-clamp-2 text-xs leading-5 text-[#667085] transition-colors hover:text-[#344054]">
                      {business.review}
                    </p>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    align="start"
                    sideOffset={6}
                    showArrow
                    className="max-w-sm rounded-lg bg-[#1E235E] p-3 text-xs leading-relaxed text-white shadow-xl"
                    arrowClassName="fill-[#1E235E]"
                  >
                    <p className="whitespace-pre-line font-normal">{business.review}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-medium text-[#667085]">Referred by</span>
              {referrerProfileHref ? (
                <Link
                  href={referrerProfileHref}
                  className="font-extrabold text-[#292D73] transition-colors hover:text-[#1E235E] hover:underline"
                >
                  {business.referredBy?.name || "Community member"}
                </Link>
              ) : (
                <span className="font-extrabold text-[#292D73]">
                  {business.referredBy?.name || "Community member"}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full border border-[#C7D2FE] bg-[#E0E7FF] px-2 py-0.5 text-[10px] font-bold text-[#3730A3]">
                <BadgeCheck className="h-3 w-3 text-[#4F46E5]" aria-hidden="true" />
                Verified Referrer
              </span>
            </div>
          </div>
        </div>

        {business.profileUrl ? (
          <div
            className={
              isListView
                ? "flex shrink-0 border-t border-[#EDF0F4] pt-4 sm:flex-row sm:items-center sm:justify-end lg:border-l lg:border-t-0 lg:border-[#EDF0F4] lg:pl-5 lg:pt-0"
                : "mt-5 w-full border-t border-[#EDF0F4] pt-4"
            }
          >
            <Link
              href={business.profileUrl}
              className={`group/btn inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#292E78] px-5 text-xs font-bold text-white shadow-[0_2px_8px_rgba(41,45,115,0.16)] transition hover:bg-[#1F2464] hover:shadow-[0_4px_14px_rgba(41,45,115,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292D73] focus-visible:ring-offset-2 ${
                isListView ? "w-full sm:w-auto" : "w-full"
              }`}
            >
              <span>View Profile</span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 text-[#C7D2FE] transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:text-white"
                aria-hidden="true"
              />
            </Link>
          </div>
        ) : null}
      </div>
    </article>
  );
}

const ServicesSearchContainer = ({
  initialSearchTerm = "",
  initialBusinessName = "",
  initialCategory = "",
  initialServiceCategoryId = "",
  initialState = "",
  initialCity = "",
}: ServicesSearchContainerProps) => {
  const router = useRouter();
  const { data: session } = useSession();
  const sessionUser = session?.user as
    | {
        token?: string;
        accessToken?: string;
        role?: string;
      }
    | undefined;
  const token = sessionUser?.accessToken ?? sessionUser?.token;
  const createConversation = useCreateConversation(token);
  const { data: profileResponse } = useProfileQuery(token);
  const profile = profileResponse?.data;
  const categoriesQuery = useServiceCategories();
  const categories = categoriesQuery.data?.data ?? [];
  const statesQuery = useLocationStates();
  const states = (statesQuery.data?.data ?? []).filter(
    (state) => !excludedStateNames.has(state.name.trim().toLowerCase()),
  );

  const [draftFilters, setDraftFilters] = useState<DraftFilters>({
    searchTerm: initialSearchTerm,
    businessName: initialBusinessName,
    category: initialCategory,
    serviceCategoryId: initialServiceCategoryId,
    minimumRating: "",
    state: initialState,
    city: initialCity,
    listingType: "all",
    claimStatus: "",
  });
  const [appliedFilters, setAppliedFilters] = useState<DraftFilters>({
    searchTerm: initialSearchTerm,
    businessName: initialBusinessName,
    category: initialCategory,
    serviceCategoryId: initialServiceCategoryId,
    minimumRating: "",
    state: initialState,
    city: initialCity,
    listingType: "all",
    claimStatus: "",
  });
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedBusiness, setSelectedBusiness] =
    useState<SelectedBusiness | null>(null);
  const [claimInstructionsBusiness, setClaimInstructionsBusiness] =
    useState<BusinessOwner | null>(null);
  const [showExistingBusinessNotice, setShowExistingBusinessNotice] =
    useState(false);
  const selectedDraftState = states.find(
    (state) => state.name === draftFilters.state,
  );
  const citiesQuery = useLocationCities(selectedDraftState);
  const cities = citiesQuery.data?.data.cities ?? [];

  useEffect(() => {
    const syncedFilters: DraftFilters = {
      searchTerm: initialSearchTerm,
      businessName: initialBusinessName,
      category: initialCategory,
      serviceCategoryId: initialServiceCategoryId,
      minimumRating: "",
      state: initialState,
      city: initialCity,
      listingType: "all",
      claimStatus: "",
    };
    setDraftFilters(syncedFilters);
    setAppliedFilters(syncedFilters);
    setPage(1);
  }, [
    initialBusinessName,
    initialCategory,
    initialCity,
    initialSearchTerm,
    initialServiceCategoryId,
    initialState,
  ]);

  const queryFilters: BusinessOwnerFilters = {
    searchTerm: appliedFilters.searchTerm,
    businessName: appliedFilters.businessName,
    page,
    limit: 10,
    serviceCategoryId: appliedFilters.serviceCategoryId,
    category: appliedFilters.category,
    minimumRating: appliedFilters.minimumRating,
    state: appliedFilters.state,
    city: appliedFilters.city,
    listingType: appliedFilters.listingType,
    claimStatus: appliedFilters.claimStatus,
  };
  const businessQuery = useBusinessOwners(queryFilters);
  const { businesses, hiddenDuplicateCount } = useMemo(
    () => {
      const results = businessQuery.data?.data ?? [];
      const claimedEmails = new Set(
        results
          .filter((business) => business.claimStatus === "claimed")
          .map(normalizeBusinessEmail)
          .filter((email): email is string => Boolean(email)),
      );
      const visibleBusinesses = results.filter((business) => {
        const email = normalizeBusinessEmail(business);
        return (
          business.claimStatus === "claimed" ||
          !email ||
          !claimedEmails.has(email)
        );
      });

      return {
        businesses: visibleBusinesses,
        hiddenDuplicateCount: results.length - visibleBusinesses.length,
      };
    },
    [businessQuery.data?.data],
  );
  const apiTotal = businessQuery.data?.meta.total ?? 0;
  const total = Math.max(0, apiTotal - hiddenDuplicateCount);
  const totalPages = Math.max(1, Math.ceil(apiTotal / 10));

  const updateFilters = (changes: Partial<DraftFilters>) => {
    setDraftFilters((current) => ({ ...current, ...changes }));
    setAppliedFilters((current) => ({ ...current, ...changes }));
    setPage(1);
  };

  const updateFilter = (name: keyof DraftFilters, value: string) => {
    updateFilters({ [name]: value });
  };

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAppliedFilters(draftFilters);
    setPage(1);
  };

  const resetFilters = () => {
    const reset: DraftFilters = {
      searchTerm: initialSearchTerm,
      businessName: initialBusinessName,
      category: "",
      serviceCategoryId: "",
      minimumRating: "",
      state: "",
      city: "",
      listingType: "all",
      claimStatus: "",
    };
    setDraftFilters(reset);
    setAppliedFilters(reset);
    setPage(1);
  };

  const openAddBusiness = () => {
    const currentRole = profile?.role ?? sessionUser?.role;

    if (currentRole === "businessOwner") {
      setShowExistingBusinessNotice(true);
      return;
    }

    router.push("/add-your-business");
  };

  const openMessageFlow = (business: BusinessOwner) => {
    if (!token) {
      const callbackUrl = `${window.location.pathname}${window.location.search}`;
      router.push(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      return;
    }

    createConversation.mutate(
      {
        businessOwnerId: business.businessOwnerId ?? business.listingId,
        subject: `Inquiry for ${business.businessName}`,
        message: `Hello ${business.businessName}, I would like to inquire about your services.`,
      },
      {
        onSuccess: (resData) => {
          const conversationId =
            resData?.conversation?._id || resData?._id;
          router.push(
            `/account/message${
              conversationId ? `?conversationId=${conversationId}` : ""
            }`,
          );
        },
      },
    );
  };

  return (
    <div className="mt-10 md:mt-14 lg:mt-16">
      <main className="min-h-screen bg-white">
        <section className="hidden bg-[#DFF0EE] px-4 py-8 sm:px-6 lg:block lg:px-8 lg:py-10">
          <div className="container">
            <BusinessSearchForm
              initialSearchTerm={initialSearchTerm}
              initialState={initialState}
              initialCity={initialCity}
            />
          </div>
        </section>

        <section className="px-4 py-4 md:py-10 sm:px-6 md:py-12 lg:px-8 lg:py-14">
          <div className="container">
            <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
              <aside className="h-fit rounded-[8px] bg-white p-5 shadow-[0_8px_24px_rgba(30,45,75,0.13)] ring-1 ring-[#E8ECF2] lg:sticky lg:top-24">
                <h2 className="text-[16px] font-semibold text-[#111827]">
                  Filter Results
                </h2>

                <form onSubmit={applyFilters} className="mt-5 space-y-2 md:space-y-3">
                  <label className="relative block">
                    <span className="sr-only">Search by service</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8F99]" />
                    <input
                      type="search"
                      value={draftFilters.searchTerm}
                      onChange={(event) =>
                        updateFilter("searchTerm", event.target.value)
                      }
                      placeholder="Search by Keyword..."
                      autoComplete="off"
                      className="h-9 md:h-11 w-full rounded-[6px] border border-[#A7A7A7] bg-white pl-10 pr-3 text-[12px] font-medium text-[#344054] outline-none placeholder:text-[#8A8F99] focus:border-[#292D73] focus:ring-2 focus:ring-[#292D73]/15"
                    />
                  </label>

                  <label className="relative block">
                    <span className="sr-only">Search by business name</span>
                    <BriefcaseBusiness className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8F99]" />
                    <input
                      type="search"
                      value={draftFilters.businessName}
                      onChange={(event) =>
                        updateFilter("businessName", event.target.value)
                      }
                      placeholder="Search by Business Name..."
                      autoComplete="off"
                      className="h-9 md:h-11 w-full rounded-[6px] border border-[#A7A7A7] bg-white pl-10 pr-3 text-[12px] font-medium text-[#344054] outline-none placeholder:text-[#8A8F99] focus:border-[#292D73] focus:ring-2 focus:ring-[#292D73]/15"
                    />
                  </label>

                  <label className="relative block">
                    <span className="sr-only">Business listing type</span>
                    <select
                      value={draftFilters.listingType}
                      onChange={(event) =>
                        updateFilters({
                          listingType: event.target.value as DraftFilters["listingType"],
                          claimStatus: "",
                        })
                      }
                      className="h-9 md:h-11 w-full appearance-none rounded-[6px] border border-[#A7A7A7] bg-white px-3 pr-9 text-[12px] font-medium text-[#8A8F99] focus:outline-none focus:ring-2 focus:ring-[#292D73]/20"
                    >
                      <option value="all">All Businesses</option>
                      <option value="registered">Registered Businesses</option>
                      <option value="referred">Referred Businesses</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8F99]" />
                  </label>

                  {draftFilters.listingType === "referred" && (
                    <label className="relative block">
                      <span className="sr-only">Referral claim status</span>
                      <select
                        value={draftFilters.claimStatus}
                        onChange={(event) => updateFilter("claimStatus", event.target.value)}
                        className="h-9 md:h-11 w-full appearance-none rounded-[6px] border border-[#A7A7A7] bg-white px-3 pr-9 text-[12px] font-medium text-[#8A8F99] focus:outline-none focus:ring-2 focus:ring-[#292D73]/20"
                      >
                        <option value="">All Referral Statuses</option>
                        <option value="unclaimed">Unclaimed</option>
                        <option value="claimed">Verified Owner</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8F99]" />
                    </label>
                  )}

                  {categoriesQuery.isPending ? (
                    <Skeleton className="h-10 w-full" />
                  ) : categoriesQuery.isError ? (
                    <button
                      type="button"
                      onClick={() => categoriesQuery.refetch()}
                      className="h-10 w-full rounded-[5px] border border-red-200 bg-red-50 px-3 text-left text-[11px] font-semibold text-red-700"
                    >
                      Categories unavailable — retry
                    </button>
                  ) : (
                    <FilterLocationDropdown
                      value={draftFilters.category}
                      options={categories
                        .filter((category) => category.isActive)
                        .map((category) => category.name)}
                      placeholder="Select Category"
                      searchPlaceholder="Search categories..."
                      emptyMessage="No category found."
                      clearLabel="All Categories"
                      onChange={(nextCategory) =>
                        updateFilters({
                          category: nextCategory,
                          serviceCategoryId: "",
                        })
                      }
                    />
                  )}

                  <label className="relative block">
                    <span className="sr-only">Minimum rating</span>
                    <select
                      value={draftFilters.minimumRating}
                      onChange={(event) =>
                        updateFilter("minimumRating", event.target.value)
                      }
                      className="h-9 md:h-11 w-full appearance-none rounded-[6px] border border-[#A7A7A7] bg-white px-3 pr-9 text-[12px] font-medium text-[#8A8F99] focus:outline-none focus:ring-2 focus:ring-[#292D73]/20"
                    >
                      <option value="">Minimum Rating</option>
                      {[5, 4, 3, 2, 1].map((rating) => (
                        <option key={rating} value={rating}>
                          {rating}+ stars
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8F99]" />
                  </label>

                  <FilterLocationDropdown
                    value={draftFilters.state}
                    options={states.map((state) => state.name)}
                    placeholder={
                      statesQuery.isError ? "States unavailable" : "State"
                    }
                    searchPlaceholder="Search states..."
                    emptyMessage="No state found."
                    clearLabel="None"
                    loading={statesQuery.isPending}
                    disabled={statesQuery.isError || states.length === 0}
                    onChange={(nextState) => {
                      updateFilters({ state: nextState, city: "" });
                    }}
                  />

                  <FilterLocationDropdown
                    value={draftFilters.city}
                    options={cities}
                    placeholder={
                      !selectedDraftState
                        ? "Select State First"
                        : citiesQuery.isError
                          ? "Cities unavailable"
                          : "City"
                    }
                    searchPlaceholder="Search cities..."
                    emptyMessage="No city found."
                    clearLabel="None"
                    loading={
                      Boolean(selectedDraftState) && citiesQuery.isPending
                    }
                    disabled={
                      !selectedDraftState ||
                      citiesQuery.isError ||
                      (!citiesQuery.isPending && cities.length === 0)
                    }
                    onChange={(nextCity) => updateFilter("city", nextCity)}
                  />

                  <button
                    type="submit"
                    disabled={businessQuery.isFetching}
                    className="h-9 md:h-11 w-full rounded-[6px] bg-[#292D73] text-[12px] font-extrabold text-white transition hover:bg-[#20255F] disabled:cursor-wait disabled:opacity-60"
                  >
                    {businessQuery.isFetching ? "Applying..." : "Apply Filters"}
                  </button>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="h-9 md:h-11 w-full rounded-[6px] bg-[#EEEEEE] text-[11px] font-extrabold text-[#292D73] transition hover:bg-[#E5E7EB]"
                  >
                    Reset
                  </button>
                </form>
              </aside>

              <div>
                <div className="mb-4 flex min-h-10 flex-wrap items-center justify-between gap-3">
                  <p
                    className="text-[12px] font-semibold text-[#515E6E] sm:text-[13px]"
                    aria-live="polite"
                  >
                    {businessQuery.isPending
                      ? "Finding businesses..."
                      : businessQuery.isError
                        ? "Search unavailable"
                        : `${total} ${businessQuery.data?.registeredOnly ? "registered " : ""}business${total === 1 ? "" : "es"} found`}
                  </p>
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                    type="button"
                    onClick={openAddBusiness}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#292D73] bg-white px-4 text-xs font-bold text-[#292D73] transition duration-300 hover:-translate-y-0.5 hover:bg-[#EEF2FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4365D0] focus-visible:ring-offset-2"
                  >
                    <BriefcaseBusiness className="h-4 w-4" />
                    Add your business
                  </button>
                  <div
                    className="inline-flex gap-2 items-center rounded-[7px] border border-[#D8DEE8] bg-[#F5F7FA] p-1"
                    role="group"
                    aria-label="Choose results view"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setViewMode("list")}
                        aria-pressed={viewMode === "list"}
                        title="List view"
                        className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-[5px] px-2.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292D73]/40 sm:px-3 ${
                          viewMode === "list"
                            ? "bg-[#292D73] text-white shadow-sm"
                            : "text-[#667085] hover:bg-white hover:text-[#292D73]"
                        }`}
                      >
                        <List className="h-4 w-4" aria-hidden="true" />
                        <span className="hidden sm:inline">List</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("grid")}
                        aria-pressed={viewMode === "grid"}
                        title="Grid view"
                        className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-[5px] px-2.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292D73]/40 sm:px-3 ${
                          viewMode === "grid"
                            ? "bg-[#292D73] text-white shadow-sm"
                            : "text-[#667085] hover:bg-white hover:text-[#292D73]"
                        }`}
                      >
                        <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                        <span className="hidden sm:inline">Grid</span>
                      </button>
                    </div>
                  </div>
                  </div>
                </div>

                {businessQuery.data?.registeredOnly && !businessQuery.isError ? (
                  <p role="status" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    Showing registered businesses. Referred listings are temporarily unavailable.
                  </p>
                ) : null}

                {businessQuery.isPending ? (
                  <BusinessCardsSkeleton />
                ) : businessQuery.isError ? (
                  <div
                    role="alert"
                    className="flex flex-col items-center rounded-[8px] border border-red-200 bg-red-50 px-6 py-12 text-center"
                  >
                    <AlertCircle className="h-9 w-9 text-red-500" />
                    <h2 className="mt-3 font-bold text-red-900">
                      Unable to load businesses
                    </h2>
                    <p className="mt-1 text-sm text-red-700">
                      {businessQuery.error instanceof Error
                        ? businessQuery.error.message
                        : "Please try again."}
                    </p>
                    <button
                      type="button"
                      onClick={() => businessQuery.refetch()}
                      className="mt-4 rounded-[5px] bg-[#292D73] px-5 py-2.5 text-xs font-bold text-white"
                    >
                      Try again
                    </button>
                  </div>
                ) : businesses.length === 0 ? (
                  <div className="rounded-xl border border-[#E3E8EF] bg-white shadow-[0_6px_18px_rgba(30,45,75,0.08)]">
                    <NoBusinessResults />
                  </div>
                ) : (
                  <div
                    className={`grid grid-cols-1 gap-4 ${
                      viewMode === "grid" ? "xl:grid-cols-2" : ""
                    }`}
                  >
                    {businesses?.map((business) => {
                      if (business.listingType === "referred") {
                        return (
                          <ReferralBusinessCard
                            key={`referred:${business.listingId}`}
                            business={business}
                            viewMode={viewMode}
                          />
                        );
                      }

                      const publicIdentifier =
                        business.businessSlug || business.username;
                      const profileHref =
                        publicIdentifier && business.service?.title
                          ? buildPublicServiceUrl(
                              publicIdentifier,
                              business.service.title,
                            )
                          : business.profileUrl ||
                            (publicIdentifier
                              ? `/${encodeURIComponent(publicIdentifier)}`
                              : `/services/businesses/${business.businessOwnerId}`);
                      const serviceTitle =
                        business.service?.title ||
                        business.category ||
                        "Local service";
                      const serviceLogoUrl = business.service?.logo?.url || (business.referredBy ? business.image || business.profilePicture : undefined);
                      const rating =
                        typeof business.rating === "number"
                          ? business.rating
                          : 0;
                      const totalReviews = business.totalReviews ?? 0;
                      const serviceDescription =
                        business.service?.description ||
                        business.bio ||
                        "Contact this business to learn more about its services.";
                      const createdAtLabel = business.createdAt
                        ? formatRelativeTime(business.createdAt)
                        : null;

                      if (viewMode === "list") {
                        return (
                          <article
                            key={`registered:${business.listingId}`}
                            className="group relative overflow-hidden rounded-xl border border-[#E3E8EF] bg-white shadow-[0_4px_16px_rgba(30,45,75,0.07)] transition duration-300 hover:-translate-y-0.5 hover:border-[#B9C9DC] hover:shadow-[0_12px_30px_rgba(30,45,75,0.13)]"
                          >
                            <div className="absolute inset-y-0 left-0 w-1 bg-[linear-gradient(180deg,#292D73,#0082D7)]" />

                            <div className="flex flex-col gap-4 p-4 pl-5 sm:pl-6 lg:flex-row lg:items-center lg:gap-5">
                              <div className="flex min-w-0 flex-1 items-center gap-3.5 sm:gap-4">
                                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-white bg-[linear-gradient(145deg,#F7F9FF_0%,#E9F2F4_100%)] shadow-[0_7px_18px_rgba(41,46,120,0.13)] ring-1 ring-[#DDE5F0] transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-[0_10px_24px_rgba(41,46,120,0.18)] sm:h-[72px] sm:w-[72px]">
                                  {serviceLogoUrl ? (
                                    <Image
                                      src={serviceLogoUrl}
                                      alt={`${serviceTitle} logo`}
                                      fill
                                      sizes="(min-width: 640px) 72px, 56px"
                                      className="object-contain p-2 transition duration-500 ease-out group-hover:scale-105 sm:p-2.5"
                                    />
                                  ) : (
                                    <BriefcaseBusiness className="absolute inset-0 m-auto h-6 w-6 text-[#98A2B3]" />
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <h3 className="truncate text-base font-extrabold leading-tight text-[#292D73] sm:text-[17px]">
                                    {business.businessName}
                                  </h3>
                                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                    <span className="inline-flex rounded-full bg-[#E6F3F2] px-2.5 py-1 text-[10px] font-semibold leading-none text-[#426078]">
                                      {business.category || serviceTitle}
                                    </span>
                                    <div
                                      className="flex items-center gap-1"
                                      aria-label={`${rating} out of 5 stars`}
                                    >
                                      <Star className="h-3.5 w-3.5 fill-[#FFB800] text-[#FFB800]" />
                                      <span className="text-[11px] font-bold text-[#292E78]">
                                        {rating.toFixed(1)}
                                      </span>
                                      <span className="text-[10px] text-[#667085]">
                                        ({totalReviews})
                                      </span>
                                    </div>
                                    {createdAtLabel && (
                                      <time
                                        dateTime={business.createdAt}
                                        className="inline-flex items-center gap-1 text-[10px] text-[#667085]"
                                      >
                                        <Clock3 className="h-3 w-3" />
                                        {createdAtLabel}
                                      </time>
                                    )}
                                  </div>
                                  {business.referredBy && business.referralProfileUrl ? (
                                    <Link href={business.referralProfileUrl} className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5962B8] hover:underline">
                                      <BadgeCheck className="h-3.5 w-3.5" /> Referred by {business.referredBy.name}
                                    </Link>
                                  ) : null}
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2 border-t border-[#EDF0F4] pt-4 sm:flex sm:items-center lg:shrink-0 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                                <Link
                                  href={profileHref}
                                  className="inline-flex h-9 items-center justify-center rounded-md bg-[#292E78] px-3.5 text-[11px] font-bold text-white transition hover:bg-[#1F2464]"
                                >
                                  View Profile
                                </Link>
                                <Link
                                  href={`/services/businesses/${business.businessOwnerId ?? business.listingId}?tab=reviews`}
                                  className="inline-flex h-9 items-center justify-center rounded-md border border-[#F2C66D] bg-[#FFF8E8] px-3.5 text-[11px] font-semibold text-[#C96800] transition hover:border-[#F8AA18] hover:bg-[#FFF2CC]"
                                >
                                  Review
                                </Link>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedBusiness({
                                      id: business.businessOwnerId ?? business.listingId,
                                      name: business.businessName,
                                    })
                                  }
                                  className="inline-flex h-9 items-center justify-center rounded-md bg-[#A7A7A7] px-3.5 text-[11px] font-bold text-white transition hover:bg-[#8E8E8E]"
                                >
                                  Report
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openMessageFlow(business)}
                                  disabled={
                                    createConversation.isPending &&
                                    createConversation.variables
                                      ?.businessOwnerId === (business.businessOwnerId ?? business.listingId)
                                  }
                                  className="inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-[#292E78] bg-white text-[#292E78] transition hover:bg-[#292E78] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                                  aria-label={`Message ${business.businessName}`}
                                >
                                  <MessageCircle className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      }

                      return (
                        <article
                          key={`registered:${business.listingId}`}
                          className="group rounded-[8px] bg-white p-4 shadow-[0_6px_18px_rgba(30,45,75,0.14)] ring-1 ring-[#E8ECF2] transition duration-200 hover:-translate-y-1"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex min-w-0 items-start gap-3">
                              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white bg-[linear-gradient(145deg,#F7F9FF_0%,#E9F2F4_100%)] shadow-[0_6px_16px_rgba(41,46,120,0.12)] ring-1 ring-[#DDE5F0] transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-[0_9px_22px_rgba(41,46,120,0.17)]">
                                {serviceLogoUrl ? (
                                  <Image
                                    src={serviceLogoUrl}
                                    alt={`${serviceTitle} logo`}
                                    fill
                                    sizes="48px"
                                    className="object-contain p-1.5 transition duration-500 ease-out group-hover:scale-105"
                                  />
                                ) : (
                                  <BriefcaseBusiness className="absolute inset-0 m-auto h-5 w-5 text-[#98A2B3]" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <h3 className="line-clamp-1 text-[15px] font-extrabold leading-tight text-[#292D73]">
                                  {business.businessName}
                                </h3>
                                <span className="mt-1 inline-flex rounded-[3px] bg-[#DFEEEE] px-2 py-0.5 text-[11px] font-semibold leading-none text-[#426078]">
                                  {business.category || serviceTitle}
                                </span>
                                {business.referredBy && business.referralProfileUrl ? (
                                  <Link href={business.referralProfileUrl} className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-[#5962B8] hover:underline">
                                    <BadgeCheck className="h-3 w-3" /> Referred by {business.referredBy.name}
                                  </Link>
                                ) : null}
                              </div>
                            </div>
                            <Link
                              href={`/services/businesses/${business.businessOwnerId ?? business.listingId}?tab=reviews`}
                              className="inline-flex h-9 shrink-0 items-center justify-center rounded-[5px] border border-[#F8AA18] bg-[#FFF6D8] px-4 text-xs font-medium text-[#E56D00] transition hover:bg-[#F8AA18] hover:text-white"
                            >
                              Review
                            </Link>
                          </div>

                          <div>
                            <div className="mt-3 flex flex-wrap items-center gap-1.5">
                              <div
                                className="flex gap-px"
                                aria-label={`${rating} out of 5 stars`}
                              >
                                {Array.from({ length: 5 }).map((_, index) => (
                                  <Star
                                    key={index}
                                    className={`h-[12px] w-[12px] ${
                                      index < Math.round(rating)
                                        ? "fill-[#FFB800] text-[#FFB800]"
                                        : "text-[#D9DEE7]"
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-xs font-bold text-[#292E78]">
                                {rating.toFixed(1)}
                              </span>
                              <span className="text-xs text-[#667085]">
                                ({totalReviews} reviews)
                              </span>
                            </div>

                            <div className="mt-3 flex items-start gap-1 text-xs text-[#667085]">
                              <MapPin className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                {[business.city, business.state]
                                  .filter(Boolean)
                                  .join(", ") ||
                                  business.address ||
                                  business.serviceArea}
                              </span>
                            </div>
                            <p className="mt-1.5 line-clamp-2 min-h-[32px] text-xs leading-[1.4] text-[#667085]">
                              {serviceDescription}
                            </p>
                            {createdAtLabel && (
                              <time
                                dateTime={business.createdAt}
                                className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#667085]"
                              >
                                <Clock3 className="h-3.5 w-3.5" />
                                {createdAtLabel}
                              </time>
                            )}
                          </div>

                          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_34px] gap-1.5">
                            <Link
                              href={profileHref}
                              className="inline-flex h-8 items-center justify-center rounded-[4px] bg-[#292E78] px-3 text-xs font-bold text-white transition hover:bg-[#1F2464]"
                            >
                              View Profile
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedBusiness({
                                  id: business.businessOwnerId ?? business.listingId,
                                  name: business.businessName,
                                })
                              }
                              className="inline-flex h-8 items-center justify-center rounded-[4px] bg-[#A7A7A7] px-3 text-xs font-bold text-white transition hover:bg-[#8E8E8E]"
                            >
                              Report
                            </button>
                            <button
                              type="button"
                              onClick={() => openMessageFlow(business)}
                              disabled={
                                createConversation.isPending &&
                                createConversation.variables?.businessOwnerId ===
                                  (business.businessOwnerId ?? business.listingId)
                              }
                              className="inline-flex h-8 items-center justify-center rounded-[4px] border border-[#292E78] bg-white text-[#292E78] transition hover:bg-[#292E78] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                              aria-label={`Message ${business.businessName}`}
                            >
                              <MessageCircle className="h-4 w-4" />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                {!businessQuery.isPending && totalPages > 1 && (
                  <nav
                    className="mt-12 flex items-center justify-center gap-2"
                    aria-label="Business results pagination"
                  >
                    <button
                      type="button"
                      onClick={() => setPage((current) => current - 1)}
                      disabled={page === 1}
                      className="flex h-8 w-8 items-center justify-center rounded border border-[#B8C0CC] text-[#667085] disabled:opacity-40"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    {Array.from({ length: totalPages }).map((_, index) => {
                      const pageNumber = index + 1;
                      return (
                        <button
                          key={pageNumber}
                          type="button"
                          onClick={() => setPage(pageNumber)}
                          className={`flex h-8 w-8 items-center justify-center rounded border text-xs font-bold ${
                            page === pageNumber
                              ? "border-[#292D73] bg-[#292D73] text-white"
                              : "border-[#B8C0CC] text-[#475467]"
                          }`}
                        >
                          {pageNumber}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setPage((current) => current + 1)}
                      disabled={page === totalPages}
                      className="flex h-8 w-8 items-center justify-center rounded border border-[#B8C0CC] text-[#667085] disabled:opacity-40"
                      aria-label="Next page"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </nav>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <ReportBusinessModal
        ownerId={selectedBusiness?.id ?? ""}
        businessName={selectedBusiness?.name ?? ""}
        open={Boolean(selectedBusiness)}
        onOpenChange={(open) => {
          if (!open) setSelectedBusiness(null);
        }}
      />

      {claimInstructionsBusiness && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101828]/60 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="claim-instructions-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setClaimInstructionsBusiness(null);
          }}
        >
          <div className="relative w-full max-w-[470px] rounded-2xl border border-white/70 bg-white p-6 shadow-[0_24px_70px_rgba(16,24,40,0.28)] sm:p-8">
            <button type="button" onClick={() => setClaimInstructionsBusiness(null)} className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E1E7EF] bg-[#F8FAFC] text-[#667085] hover:text-[#292D73]" aria-label="Close claim instructions"><X className="h-4 w-4" /></button>
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#EEF1FF] text-[#292D73]"><ShieldCheck className="h-7 w-7" /></span>
            <h2 id="claim-instructions-title" className="mt-5 pr-8 text-xl font-extrabold text-[#171A3A]">Claim {claimInstructionsBusiness.businessName}</h2>
            <p className="mt-3 text-sm leading-6 text-[#667085]">A secure claim link was sent to the business email supplied by the referrer. The owner must open that email, use the secure link, and sign in with the same verified email address.</p>
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">For security, a public directory visitor cannot start the claim without the private email token.</p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              <button type="button" onClick={() => setClaimInstructionsBusiness(null)} className="h-11 rounded-lg border border-[#D0D5DD] text-xs font-bold text-[#475467] hover:bg-[#F8FAFC]">Close</button>
              <Link href={claimInstructionsBusiness.profileUrl} className="inline-flex h-11 items-center justify-center rounded-lg bg-[#292D73] px-4 text-xs font-bold text-white hover:bg-[#20255F]">View Profile</Link>
            </div>
          </div>
        </div>
      )}

      {showExistingBusinessNotice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101828]/60 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="existing-business-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowExistingBusinessNotice(false);
            }
          }}
        >
          <div className="relative w-full max-w-[440px] overflow-hidden rounded-2xl border border-white/70 bg-white shadow-[0_24px_70px_rgba(16,24,40,0.28)]">
            <div className="h-1.5 bg-[linear-gradient(90deg,#292D73_0%,#5962B8_55%,#75B8AE_100%)]" />
            <button
              type="button"
              onClick={() => setShowExistingBusinessNotice(false)}
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E1E7EF] bg-[#F8FAFC] text-[#667085] transition hover:bg-[#EEF2F6] hover:text-[#292D73] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4365D0]/40"
              aria-label="Close business notice"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="px-6 py-8 text-center sm:px-8">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#EEF1FF] text-[#292D73]">
                <BriefcaseBusiness className="h-7 w-7" aria-hidden="true" />
              </span>
              <h2
                id="existing-business-title"
                className="mt-5 text-xl font-extrabold text-[#171A3A] sm:text-2xl"
              >
                Your business is already listed
              </h2>
              <p className="mx-auto mt-2 max-w-[340px] text-sm leading-6 text-[#667085]">
                You already have a business in the SideQuote directory. You can
                view and manage its information from your dashboard.
              </p>

              <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setShowExistingBusinessNotice(false)}
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-[#D0D5DD] bg-white px-5 text-xs font-bold text-[#475467] transition hover:bg-[#F8FAFC]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/overview")}
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-5 text-xs font-bold text-white shadow-[0_6px_14px_rgba(41,45,115,0.18)] transition hover:bg-[#20255F]"
                >
                  Go to Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ServicesSearchContainer;
