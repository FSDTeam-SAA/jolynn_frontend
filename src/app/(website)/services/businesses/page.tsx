import ServicesSearchContainer from "./_components/services-search-container";

type BusinessesPageProps = {
  searchParams?: {
    searchTerm?: string;
    businessName?: string;
    category?: string;
    serviceCategoryId?: string;
    state?: string;
    city?: string;
  };
};

const BusinessesPage = ({ searchParams }: BusinessesPageProps) => {
  return (
    <ServicesSearchContainer
      initialSearchTerm={searchParams?.searchTerm}
      initialBusinessName={searchParams?.businessName}
      initialCategory={searchParams?.category}
      initialServiceCategoryId={searchParams?.serviceCategoryId}
      initialState={searchParams?.state}
      initialCity={searchParams?.city}
    />
  );
};

export default BusinessesPage;
