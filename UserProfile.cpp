#include "UserProfile.hpp"

UserProfile::UserProfile(std::string& u, std::string& e, std::string& b)
{
    std::cout<< u << " " << e <<" " << b;
}

#pragma Getters and Setters

//Getters
const std::string& UserProfile::GetUsername()
{
    return _username;
}

const std::string& UserProfile::GetEmail()
{
    return _email;
}

const std::string& UserProfile::GetBio()
{
    return _bio;
}

//Setters
void UserProfile::SetUsername(const std::string& value)
{
    _username = value;
}

void UserProfile::SetEmail(const std::string& value)
{
    _email = value;
}

void UserProfile::SetBio(const std::string& value)
{
    _bio = value;
}

#pragma endregion