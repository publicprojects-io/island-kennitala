// The README's code examples, run as tests so that the README cannot drift from the code.
// Generated from the same snippets as the README.
using System.Linq;
using Xunit;

namespace PublicProjects.Tests;

public class IslandKennitalaReadmeTests
{
    /// <summary>README: 1. Validate what the user typed</summary>
    [Fact]
    public void Tutorial1()
    {
        var typed = "120174-3399";
        if (IslandKennitala.Validate(typed) is null)
        {
            // Accept the value.
        }
        Assert.True(IslandKennitala.IsValid(typed));
    }

    /// <summary>README: 2. Tell the user what is wrong</summary>
    [Fact]
    public void Tutorial2()
    {
        static string Message(IslandKennitalaError error) => error switch
        {
                IslandKennitalaError.Characters => "This number contains characters that are not allowed.",
                IslandKennitalaError.Length => "This number has the wrong number of characters.",
                IslandKennitalaError.Checksum => "This number looks mistyped: its check digit does not match.",
                IslandKennitalaError.Date => "The date of birth in this number is not a real date.",
                IslandKennitalaError.Structure => "This number does not follow the issuing rules.",
            _ => "This number is not valid.",
        };

        var error = IslandKennitala.Validate("\u00a720174-3399");
        Assert.Equal("This number contains characters that are not allowed.", error is { } e ? Message(e) : "");
    }

    /// <summary>README: 3. Keep the validated value</summary>
    [Fact]
    public void Tutorial3()
    {
        static string Record(IslandKennitala id) => $"stored {id.Value.Length} characters";

        var id = IslandKennitala.Parse("120174-3399");
        Assert.Equal("1201743399", id.Value);
        Assert.Equal("stored 10 characters", Record(id));
    }

    /// <summary>README: 4. Normalize before storing</summary>
    [Fact]
    public void Tutorial4()
    {
        Assert.Equal("1201743399", IslandKennitala.Compact("120174-3399"));
    }

    /// <summary>README: 5. Check many values at once</summary>
    [Fact]
    public void Tutorial5()
    {
        string[] inputs = ["120174-3399", "\u00a720174-3399", ""];
        var accepted = inputs.Where(IslandKennitala.IsValid).ToArray();
        Assert.Equal(new[] { "120174-3399" }, accepted);

        var problems = inputs.Select(IslandKennitala.Validate).Where(error => error is not null).ToArray();
        Assert.Equal(2, problems.Length);
    }

    /// <summary>README: 6. Catch an invalid value</summary>
    [Fact]
    public void Tutorial6()
    {
        var thrown = Assert.Throws<IslandKennitalaException>(() => IslandKennitala.Parse("\u00a720174-3399"));
        Assert.Equal(IslandKennitalaError.Characters, thrown.Error);
        Assert.False(IslandKennitala.TryParse("\u00a720174-3399", out _));
    }
}
