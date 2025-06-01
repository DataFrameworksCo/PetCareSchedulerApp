import UserProfileDropdown from "@/components/user-profile-dropdown";

export default function Header() {
  return (
    <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
            PetCare Pro
          </h1>
        </div>
        
        <div className="flex items-center space-x-4">
          <UserProfileDropdown />
        </div>
      </div>
    </header>
  );
}