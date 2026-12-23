import UserProfile from "./_components/user-profile";
import { decodeRouteSegment } from "@/lib/public-username";

type UserProfilePageProps = {
  params: {
    username: string;
  };
  searchParams: {
    service?: string | string[];
  };
};

const UserProfilePage = ({ params, searchParams }: UserProfilePageProps) => {
  const serviceSlug = Array.isArray(searchParams.service)
    ? searchParams.service[0]
    : searchParams.service;

  return (
    <UserProfile
      username={decodeRouteSegment(params.username)}
      serviceSlug={serviceSlug}
    />
  );
};

export default UserProfilePage;
