#include <iostream>
#include <vector>

class UserProfile
{
    public:
    UserProfile(std::string& u, std::string& e, std::string& b) : _username(u), _email(e), _bio(b) {};

    const std::string& GetUsername();
    const std::string& GetEmail();
    const std::string& GetBio();
    void SetUsername(const std::string& value);
    void SetEmail(const std::string& value);
    void SetBio(const std::string& value);
    
    protected:

    private:

    std::string _username;
    std::string _email;
    std::string _bio;

    //std::vector<Skill> _skillsOffered;
    //std::vector<Skill> _skillsWanted;
};